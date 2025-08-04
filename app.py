import re
import os
import sys
import chardet
import datetime
import json
import jwt
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
import csv
from xml.etree import ElementTree as ET

def clean_float(texto):
    try:
        match = re.search(r"[-+]?\d*[\.,]?\d+", texto)
        if not match:
            raise ValueError(f"Sin número válido: '{texto}'")
        valor = match.group().replace(',', '.')
        return float(valor)
    except Exception as e:
        raise ValueError(f"No se pudo convertir a float: '{texto}' → {e}")

# === CONFIGURACIÓN DE RUTA PARA SERVIR FRONTEND ===
if hasattr(sys, '_MEIPASS'):
    static_folder = os.path.join(sys._MEIPASS, 'frontend/build')
else:
    static_folder = os.path.join(os.path.dirname(__file__), 'frontend/build')

app = Flask(__name__, static_folder=static_folder, static_url_path="/")
CORS(app)

SECRET_KEY = "clave-super-secreta"
INI_FILE = "Point.ini"
ALLOWED_EXTENSIONS = {'csv', 'kml'}

STATE_FILE = 'admin_state.json'

# === AUTENTICACIÓN ===
def cargar_estado():
    if os.path.exists(STATE_FILE):
        with open(STATE_FILE, 'r') as f:
            return json.load(f)
    return {"first_login": None, "bloqueado": False}

def guardar_estado(estado):
    with open(STATE_FILE, 'w') as f:
        json.dump(estado, f)

@app.route('/login', methods=['POST'])
def login():
    data = request.json

    if data['username'] == 'admin' and data['password'] == '1234':
        estado = cargar_estado()
        ahora = datetime.datetime.utcnow()

        # Verificar si ya expiró permanentemente (bloqueado)
        if estado.get('bloqueado', False):
            return jsonify({'error': 'El usuario admin ya expiró y no puede iniciar sesión nuevamente'}), 403

        # Verificar si ya se había logueado antes
        primer_login = estado.get('first_login')
        if primer_login:
            primer_login_dt = datetime.datetime.fromisoformat(primer_login)
            diferencia = (ahora - primer_login_dt).total_seconds()

            if diferencia > 72000:
                # Pasaron más de 20 Horas → bloquear permanentemente
                estado['bloqueado'] = True
                guardar_estado(estado)
                return jsonify({'error': 'El usuario admin ya expiró y no puede iniciar sesión nuevamente'}), 403
        else:
            # Guardar el primer login si no existe
            estado['first_login'] = ahora.isoformat()
            guardar_estado(estado)

        # Generar token normalmente
        expiration = ahora + datetime.timedelta(days=14)  # o días=1 si prefieres
        token = jwt.encode({'user': 'admin', 'exp': expiration}, SECRET_KEY, algorithm='HS256')
        return jsonify({'token': token})

    return jsonify({'error': 'Credenciales inválidas'}), 401


@app.route('/verificar', methods=['POST'])
def verificar():
    token = request.json.get('token')
    try:
        jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
        return jsonify({'valid': True})
    except jwt.ExpiredSignatureError:
        return jsonify({'valid': False, 'reason': 'expirado'}), 401
    except Exception:
        return jsonify({'valid': False, 'reason': 'inválido'}), 401

# === FUNCIONES PARA GESTIÓN INI ===
def detectar_codificacion(ruta):
    with open(ruta, 'rb') as f:
        resultado = chardet.detect(f.read())
    return resultado['encoding']

def leer_ini_completo(ruta):
    codificacion = detectar_codificacion(ruta)
    with open(ruta, 'r', encoding=codificacion) as f:
        lineas = f.readlines()
    return lineas, codificacion

def parsear_puntos_desde_lineas(lineas):
    puntos = {}
    current_point = None
    for linea in lineas:
        linea_limpia = linea.strip()
        if not linea_limpia or linea_limpia.startswith(";"):
            continue
        if linea_limpia.startswith("[") and linea_limpia.endswith("]"):
            current_point = linea_limpia.strip("[]")
            puntos[current_point] = {}
        elif "=" in linea_limpia and current_point:
            k, v = linea_limpia.split("=", 1)
            puntos[current_point][k.strip()] = v.strip()
    return puntos

def guardar_ini_respetando_lineas(ruta, puntos_actualizados, codificacion):
    lineas_originales, _ = leer_ini_completo(ruta)
    nuevas_lineas = []
    current_point = None
    skip_section = False
    campos_agregados = {}

    for linea in lineas_originales:
        linea_strip = linea.strip()

        if linea_strip.startswith("[") and linea_strip.endswith("]"):
            current_point = linea_strip.strip("[]")
            skip_section = current_point not in puntos_actualizados
            if not skip_section:
                nuevas_lineas.append(linea)
                campos_agregados[current_point] = set()
        elif current_point and not skip_section:
            if "=" in linea:
                k = linea.split("=", 1)[0].strip()
                if k in puntos_actualizados[current_point]:
                    nuevo_valor = puntos_actualizados[current_point][k]
                    nuevas_lineas.append(f"{k}={nuevo_valor}\n")
                    campos_agregados[current_point].add(k)
                else:
                    nuevas_lineas.append(linea)
            else:
                nuevas_lineas.append(linea)
        elif not current_point:
            nuevas_lineas.append(linea)

    # Añadir claves nuevas para puntos ya existentes
    for punto_id, campos in puntos_actualizados.items():
        if punto_id in campos_agregados:
            for k, v in campos.items():
                if k not in campos_agregados[punto_id]:
                    nuevas_lineas.append(f"{k}={v}\n")

    # Agregar puntos nuevos que no existían
    for punto_id, campos in puntos_actualizados.items():
        if not any(f"[{punto_id}]" in l for l in nuevas_lineas):
            nuevas_lineas.append(f"\n[{punto_id}]\n")
            for k, v in campos.items():
                nuevas_lineas.append(f"{k}={v}\n")

    with open(ruta, 'w', encoding=codificacion) as f:
        f.writelines(nuevas_lineas)
def archivo_permitido(nombre):
    return '.' in nombre and nombre.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# === API ENDPOINTS ===
@app.route('/puntos', methods=['GET'])
def obtener_puntos():
    lineas, _ = leer_ini_completo(INI_FILE)
    puntos = parsear_puntos_desde_lineas(lineas)
    salida = []
    for k, p in puntos.items():
        if all(campo in p for campo in ['name', 'latitude', 'longitude']):
            try:
                salida.append({
                    'id': k,
                    'name': p['name'],
                    'latitude': float(p['latitude']),
                    'longitude': float(p['longitude']),
                    'type': p.get('type', ''),
                    'address': p.get('address', ''),
                    'icon': p.get('icon', ''),
                    'description': p.get('description', ''),
                    'update': p.get('update', '')
                })
            except:
                continue
    return jsonify(salida)

@app.route('/puntos', methods=['POST'])
def crear_punto():
    data = request.get_json(force=True)
    lineas, cod = leer_ini_completo(INI_FILE)
    puntos = parsear_puntos_desde_lineas(lineas)
    nuevo_id = f"point{max([int(k[5:]) for k in puntos if k.startswith('point') and k[5:].isdigit()] + [0]) + 1}"
    puntos[nuevo_id] = {
        'name': data.get('name', ''),
        'latitude': str(data.get('latitude', '')),
        'longitude': str(data.get('longitude', '')),
        'type': data.get('type', ''),
        'address': data.get('address', ''),
        'icon': data.get('icon', ''),
        'description': data.get('description', ''),
        'update': data.get('update', '')
    }
    guardar_ini_respetando_lineas(INI_FILE, puntos, cod)
    return jsonify({'id': nuevo_id}), 201

@app.route('/puntos/<point_id>', methods=['PUT'])
def actualizar_punto(point_id):
    data = request.get_json(force=True)
    lineas, cod = leer_ini_completo(INI_FILE)
    puntos = parsear_puntos_desde_lineas(lineas)
    if point_id in puntos:
        for campo in ['name', 'latitude', 'longitude', 'type', 'address', 'icon', 'description', 'update']:
            if campo in data:
                puntos[point_id][campo] = str(data[campo])
        guardar_ini_respetando_lineas(INI_FILE, puntos, cod)
        return jsonify({'msg': 'actualizado'})
    return jsonify({'error': 'no encontrado'}), 404

@app.route('/puntos/<point_id>', methods=['DELETE'])
def eliminar_punto(point_id):
    lineas, cod = leer_ini_completo(INI_FILE)
    puntos = parsear_puntos_desde_lineas(lineas)
    if point_id in puntos:
        del puntos[point_id]
        guardar_ini_respetando_lineas(INI_FILE, puntos, cod)
        return jsonify({'msg': 'eliminado'})
    return jsonify({'error': 'no encontrado'}), 404

@app.route('/importar', methods=['POST'])
def importar_puntos():
    if 'archivo' not in request.files:
        return jsonify({'error': 'No se envió ningún archivo'}), 400

    archivo = request.files['archivo']
    if archivo.filename == '' or not archivo_permitido(archivo.filename):
        return jsonify({'error': 'Formato no soportado'}), 400

    nombre_seguro = secure_filename(archivo.filename)
    extension = nombre_seguro.rsplit('.', 1)[1].lower()

    lineas, cod = leer_ini_completo(INI_FILE)
    puntos = parsear_puntos_desde_lineas(lineas)
    nuevo_id_base = max([int(k[5:]) for k in puntos if k.startswith('point') and k[5:].isdigit()] + [0])

    if extension == 'csv':
        contenido = archivo.read().decode('utf-8').splitlines()
        lector = csv.DictReader(contenido)
        for fila in lector:
            nuevo_id_base += 1
            puntos[f"point{nuevo_id_base}"] = {
                'name': fila.get('name', ''),
                'latitude': fila.get('latitude', ''),
                'longitude': fila.get('longitude', ''),
                'type': fila.get('type', ''),
                'address': fila.get('address', ''),
                'icon': fila.get('icon', ''),
                'description': fila.get('description', ''),
                'update': fila.get('update', '')
            }

    elif extension == 'kml':
        contenido = archivo.read()
        tree = ET.ElementTree(ET.fromstring(contenido))
        ns = {'kml': 'http://www.opengis.net/kml/2.2'}
        for placemark in tree.findall('.//kml:Placemark', ns):
            nombre = placemark.findtext('kml:name', '', ns)
            coords = placemark.find('.//kml:coordinates', ns)
            if coords is not None:
                lon, lat, *_ = coords.text.strip().split(',')
                nuevo_id_base += 1
                puntos[f"point{nuevo_id_base}"] = {
                    'name': nombre,
                    'latitude': lat,
                    'longitude': lon,
                    'type': '',
                    'address': '',
                    'icon': '',
                    'description': '',
                    'update': ''
                }

    guardar_ini_respetando_lineas(INI_FILE, puntos, cod)
    return jsonify({'msg': 'Importación completada'}), 200
@app.route('/api/gps', methods=['GET'])
def obtener_posiciones_rastrac():
    ruta_base = "C:/Rtmx/Reports"
    hoy = datetime.datetime.now()
    ruta_dia = os.path.join(ruta_base, hoy.strftime('%Y'), hoy.strftime('%B'), hoy.strftime('%d'))

    posiciones = []

    if not os.path.isdir(ruta_dia):
        return jsonify([])

    for archivo in os.listdir(ruta_dia):
        if archivo.endswith(".txt"):
            ruta = os.path.join(ruta_dia, archivo)
            try:
                with open(ruta, "r", encoding="utf-8", errors="ignore") as f:
                    lineas = f.readlines()
                    if len(lineas) > 1:
                        ultima = lineas[-1].strip().split("\t")
                        if len(ultima) >= 24:
                            velocidad_str = ultima[11].replace(" km/h", "").strip()
                            posiciones.append({
                                "alias": ultima[0],
                                "id": ultima[1],
                                "fecha": ultima[2],
                                "hora": ultima[3],
                                "calle": ultima[4],
                                "callesCercanas": ultima[5],
                                "ciudad": ultima[6],
                                "estado": ultima[7],
                                "cp": ultima[8],
                                "lat": float(ultima[9]),
                                "lon": float(ultima[10]),
                                "velocidad": float(velocidad_str),
                                "curso": ultima[12],
                                "altitud": ultima[13],
                                "evento": ultima[14],
                                "entradas": ultima[15],
                                "distancia": ultima[16],
                                "puntoCercano": ultima[17],
                                "mensaje": ultima[18],
                                "gps": ultima[19],
                                "sats": ultima[20],
                                "fechaPC": ultima[21],
                                "horaPC": ultima[22],
                                "advertencias": ultima[23],
                            })
            except Exception as e:
                print(f"Error en archivo {archivo}: {e}")
                continue

    return jsonify(posiciones)

# === SERVIR FRONTEND REACT ===
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react(path):
    if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    else:
        return send_from_directory(app.static_folder, 'index.html')

# === INICIO SERVIDOR ===
if __name__ == '__main__':
    import webbrowser
    import threading

    def open_browser():
        webbrowser.open("http://127.0.0.1:5000")

    # Solo abrir navegador si NO está corriendo como recarga del debugger
    if not os.environ.get("WERKZEUG_RUN_MAIN"):
        threading.Timer(1.0, open_browser).start()

    app.run(host='0.0.0.0', port=5000, debug=False)