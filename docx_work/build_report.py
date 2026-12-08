from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

src = r'C:\Users\ASUS\Descargas\Deberes\Actividad de Formación Investigativa.docx'
out = r'C:\Users\ASUS\Documents\Proyectos\Practicas_h\backend\Informe_Chat_Sockets.docx'
doc = Document(src)

body = doc._element.body
for child in list(body):
    if child.tag != qn('w:sectPr'):
        body.remove(child)

styles = doc.styles
styles['Normal'].font.name = 'Arial'
styles['Normal'].font.size = Pt(11)
for name, size in [('Heading 1', 14), ('Heading 2', 12)]:
    styles[name].font.name = 'Arial'
    styles[name].font.size = Pt(size)
    styles[name].font.bold = True
    styles[name].font.color.rgb = RGBColor(0,0,0)

def para(text='', style=None, bold=False, align=None):
    p = doc.add_paragraph(style=style)
    if text:
        r = p.add_run(text); r.bold = bold; r.font.name = 'Arial'; r.font.size = Pt(11)
    if align is not None: p.alignment = align
    p.paragraph_format.space_after = Pt(6)
    return p

title = para('Informe del Backend de Chat en Tiempo Real', align=WD_ALIGN_PARAGRAPH.CENTER)
title.runs[0].font.name = 'Arial'; title.runs[0].font.size = Pt(18); title.runs[0].font.bold = True
para('Autor: Kevin Willams Chicaiza Saldaña', align=WD_ALIGN_PARAGRAPH.CENTER)
para('2026-2027', align=WD_ALIGN_PARAGRAPH.CENTER)
para('')

para('Introducción', 'Heading 1')
para('En la presente práctica se implementó y comprobó un backend de mensajería en tiempo real con arquitectura MVC. El sistema combina una API REST con Socket.IO, autenticación mediante JSON Web Tokens, PostgreSQL y Prisma ORM. El objetivo fue permitir el registro de usuarios, la creación de conversaciones, el almacenamiento de mensajes y su entrega simultánea a los participantes autorizados.')
para('La implementación se realizó dentro del repositorio sockets-backend-chat. Las rutas reciben las solicitudes, los controladores coordinan las respuestas y los servicios concentran las reglas de negocio y las consultas a la base de datos. No se construyó una interfaz gráfica porque la práctica solicita comprobar el funcionamiento mediante Postman y clientes de terminal.')

para('Objetivos', 'Heading 1')
para('• Organizar el backend con responsabilidades separadas para rutas, controladores, servicios y modelos.\n• Proteger las solicitudes HTTP y las conexiones Socket.IO con JWT.\n• Verificar la pertenencia a una conversación antes de consultar o guardar mensajes.\n• Persistir los mensajes y demostrar su recepción en dos clientes conectados.')

para('Diseño de la solución', 'Heading 1')
para('El modelo de datos se define en prisma/schema.prisma e incluye las entidades User, Conversation, ConversationMember y Message. ConversationMember resuelve la relación de muchos usuarios con muchas conversaciones. La contraseña se guarda con bcrypt y nunca se incluye en las respuestas públicas.')
para('La API expone registro, login, consulta de usuarios, creación y consulta de conversaciones, historial paginado y envío de mensajes. Socket.IO autentica el token durante el handshake, asigna cada conexión a una sala de usuario y emite message:new únicamente a los participantes de la conversación.')

para('Implementación realizada', 'Heading 1')
items = [
    ('Configuración', 'Variables de entorno validadas con Zod, conexión única de Prisma, PostgreSQL y migración aplicada.'),
    ('Autenticación', 'Registro, inicio de sesión, hash de contraseñas, JWT HS256 con expiración de ocho horas y middleware Bearer.'),
    ('Conversaciones', 'Creación con al menos dos usuarios, listado de conversaciones propias y validación de participantes.'),
    ('Mensajes', 'Guardado persistente, autor obtenido del JWT, validación de contenido y paginación mediante cursor.'),
    ('Tiempo real', 'Socket.IO autenticado, salas por usuario, confirmación del emisor y difusión limitada a los participantes.'),
]
for h, t in items:
    p = doc.add_paragraph(style='List Paragraph'); p.paragraph_format.space_after = Pt(4)
    r=p.add_run(h + ': '); r.bold=True; r.font.name='Arial'; r.font.size=Pt(11)
    r=p.add_run(t); r.font.name='Arial'; r.font.size=Pt(11)

para('Pruebas y resultados', 'Heading 1')
para('La migración de Prisma quedó aplicada y el cliente fue generado correctamente. El endpoint /api/health respondió status ok y database connected. También se ejecutaron pruebas de registro, creación de conversación, envío de mensajes, paginación y control de acceso.')

table = doc.add_table(rows=1, cols=3)
table.alignment = WD_TABLE_ALIGNMENT.CENTER
headers = ['Prueba', 'Resultado esperado', 'Resultado obtenido']
for i, text in enumerate(headers):
    cell = table.rows[0].cells[i]; cell.text = text; cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    tcPr = cell._tc.get_or_add_tcPr(); shd = OxmlElement('w:shd'); shd.set(qn('w:fill'), '1F4E78'); tcPr.append(shd)
    for run in cell.paragraphs[0].runs: run.font.bold=True; run.font.color.rgb=RGBColor(255,255,255); run.font.name='Arial'; run.font.size=Pt(9)
rows = [
    ('Registro y login', '201 y 200; sin password', 'Verificado; respuesta con id, name, email y token.'),
    ('Correo duplicado y contraseña incorrecta', '409 y 401', 'Verificado mediante solicitudes REST.'),
    ('Conversación y mensajes', 'Creación y persistencia', 'Verificado con mensajes almacenados en PostgreSQL.'),
    ('Paginación limit=2', 'Cursor sin repetir IDs', 'Verificado con nextCursor y páginas de dos mensajes.'),
    ('Usuario ajeno', '403 sin inserción', 'Verificado; usuario externo rechazado.'),
    ('Socket.IO bidireccional', 'Dos receptores reciben message:new', 'Verificado con scripts/verify-socket.js; se recibieron 2 eventos.'),
    ('Salud del servicio', 'Base de datos conectada', 'Verificado: {"status":"ok","database":"connected"}.'),
]
for row in rows:
    cells = table.add_row().cells
    for i, text in enumerate(row):
        cells[i].text = text; cells[i].vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        for p in cells[i].paragraphs:
            for run in p.runs: run.font.name='Arial'; run.font.size=Pt(9)

para('Comprobación con clientes de terminal', 'Heading 2')
para('La demostración se realiza iniciando bun run dev y ejecutando bun run test:chat con el token de cada participante y el mismo ID de conversación. Ambos clientes muestran Conectado. Escribe un mensaje en cada terminal para comprobar el evento message:new. El historial REST permite recuperar los mensajes enviados durante una desconexión.')

para('Resultados', 'Heading 1')
para('El backend puede iniciarse con bun run dev, conecta correctamente con PostgreSQL y conserva los datos mediante Prisma. Los permisos se aplican antes de leer o guardar mensajes, por lo que un usuario que no pertenece a la conversación recibe un error 403. El envío por REST y el envío por Socket.IO utilizan el mismo servicio de creación de mensajes, lo que mantiene una sola regla de validación y persistencia.')

para('Conclusiones', 'Heading 1')
para('La práctica permitió construir un chat funcional con separación MVC y comunicación híbrida. REST resulta adecuado para autenticación, administración de conversaciones e historial; Socket.IO permite entregar mensajes sin esperar una nueva consulta del cliente. Guardar el mensaje antes de emitirlo garantiza que el historial sea la fuente de recuperación cuando un participante está desconectado. Obtener senderId desde el JWT evita la suplantación de usuarios y requireMembership protege la información de cada conversación.')
para('Como mejora futura se podría añadir idempotencia para evitar duplicados en reintentos y recuperación automática de eventos pendientes. Estas funciones quedan fuera del alcance de la práctica.')

doc.save(out)
print(out)
