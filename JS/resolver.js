
let cronometro = null;
let examenActual = null;
let tiempoRestante = 0;
var totalSegundos = 0;
let respuestasElegidas = {};
let idEstudiante = '';
let nombreEstudiante = '';
let codigoExamenPendiente = null;
var pausado = false;

function obtenerExamenes() {
    return JSON.parse(localStorage.getItem('examenes')) || [];
}

function escaparHtml(texto) {
    const div = document.createElement('div');
    div.textContent = texto ?? '';
    return div.innerHTML;
}

function mostrarNotificacion(mensaje, tipo) {
    const notificacion = document.getElementById('notificacion');
    if (!notificacion) {
        window.alert(mensaje);
        return;
    }
    notificacion.textContent = mensaje;
    notificacion.className = 'visible ' + (tipo || '');
    setTimeout(() => {
        notificacion.className = '';
    }, 3000);
}

function mostrarVista(idVista) {
    document.querySelectorAll('main').forEach(seccion => {
        seccion.classList.add('vista-oculta');
    });
    document.getElementById(idVista).classList.remove('vista-oculta');
}

// ───────── Listado de exámenes ─────────

// Feature 2: acepta filtro para buscar
function renderizarExamenes(filtro) {
    var examenes = obtenerExamenes();
    var filtroDuracion = document.getElementById('filtro-tiempo') ? document.getElementById('filtro-tiempo').value : '';
    var filtroOrden = document.getElementById('filtro-orden-resolver') ? document.getElementById('filtro-orden-resolver').value : '';

    // aqui filtramos si hay texto de busqueda
    if (filtro) {
        var lista = [];
        for (var i = 0; i < examenes.length; i++) {
            var e = examenes[i];
            if (e.titulo.toLowerCase().includes(filtro.toLowerCase()) || e.codigo.toLowerCase().includes(filtro.toLowerCase())) {
                lista.push(e);
            }
        }
        examenes = lista;
    }

    // filtro por duracion maxima
    if (filtroDuracion) {
        var listaFiltrada = [];
        for (var k = 0; k < examenes.length; k++) {
            if (Number(examenes[k].tiempo) <= Number(filtroDuracion)) {
                listaFiltrada.push(examenes[k]);
            }
        }
        examenes = listaFiltrada;
    }

    // ordenar por criterio elegido
    examenes.sort(function(a, b) {
        if (filtroOrden === 'titulo') {
            if (a.titulo < b.titulo) return -1;
            if (a.titulo > b.titulo) return 1;
            return 0;
        }
        if (filtroOrden === 'tiempo-asc') return Number(a.tiempo) - Number(b.tiempo);
        if (filtroOrden === 'tiempo-desc') return Number(b.tiempo) - Number(a.tiempo);
        if (filtroOrden === 'pct-asc') return Number(a.porcentaje) - Number(b.porcentaje);
        if (filtroOrden === 'pct-desc') return Number(b.porcentaje) - Number(a.porcentaje);
        return 0;
    });

    const cuadricula = document.getElementById('cuadricula-examenes');

    if (!examenes.length) {
        cuadricula.innerHTML = `
            <div class="estado-vacio">
                <p>Los administradores aún no han publicado exámenes.</p>
            </div>
        `;
        return;
    }

    cuadricula.innerHTML = examenes.map(examen => {
        // Feature 19: badge si no tiene preguntas
        var sinPreguntas = !examen.preguntas || examen.preguntas.length === 0;
        return `
            <div class="tarjeta-examen">
                <div class="codigo-examen">${escaparHtml(examen.codigo)}</div>
                <div class="nombre-examen">
                    ${escaparHtml(examen.titulo)}
                    ${sinPreguntas ? '<span style="color:red; font-size:0.7rem;">Sin preguntas</span>' : ''}
                </div>
                <div class="descripcion-examen">${escaparHtml(examen.descripcion || '')}</div>
                <div class="meta-examen">
                    <div class="elemento-meta"><strong>${examen.tiempo} min</strong>Tiempo</div>
                    <div class="elemento-meta"><strong>${examen.porcentaje}%</strong>Aprobación</div>
                    <div class="elemento-meta"><strong>${examen.preguntas ? examen.preguntas.length : 0}</strong>Preguntas</div>
                </div>
                <button class="btn-iniciar-examen" data-codigo="${escaparHtml(examen.codigo)}">
                    Iniciar examen
                </button>
            </div>
        `;
    }).join('');

    cuadricula.querySelectorAll('.btn-iniciar-examen').forEach(boton => {
        boton.addEventListener('click', () => abrirModalEstudiante(boton.dataset.codigo));
    });
}

// ───────── Modal de datos del estudiante ─────────

function abrirModalEstudiante(codigoExamen) {
    codigoExamenPendiente = codigoExamen;
    const examen = obtenerExamenes().find(e => e.codigo === codigoExamen);
    if (!examen) return;

    document.getElementById('titulo-modal-examen').textContent = examen.titulo;
    document.getElementById('campo-identificacion-estudiante').value = '';
    document.getElementById('campo-nombre-estudiante').value = '';
    document.getElementById('modal-estudiante').classList.add('abierto');
}

function cerrarModalEstudiante() {
    document.getElementById('modal-estudiante').classList.remove('abierto');
    codigoExamenPendiente = null;
}

function comenzarExamen() {
    const identificacion = document.getElementById('campo-identificacion-estudiante').value.trim();
    const nombre = document.getElementById('campo-nombre-estudiante').value.trim();

    if (!identificacion || !nombre) {
        mostrarNotificacion('Ingresa tu identificación y nombre.', 'error');
        return;
    }

    const examen = obtenerExamenes().find(e => e.codigo === codigoExamenPendiente);
    if (!examen) return;

    if (!examen.preguntas || examen.preguntas.length === 0) {
        mostrarNotificacion('Este examen no tiene preguntas configuradas.', 'error');
        return;
    }

    // Feature 7: verificar limite de intentos antes de arrancar
    if (examen.maxIntentos > 0) {
        var intentos = JSON.parse(localStorage.getItem('intentos')) || {};
        var clave = examen.codigo + '_' + identificacion;
        var intentosUsados = intentos[clave] || 0;
        if (intentosUsados >= examen.maxIntentos) {
            mostrarNotificacion('Ya alcanzaste el límite de intentos para este examen.', 'error');
            return;
        }
    }

    idEstudiante = identificacion;
    nombreEstudiante = nombre;
    examenActual = examen;
    respuestasElegidas = {};
    pausado = false;

    cerrarModalEstudiante();
    renderizarExamenActivo();
}

// ───────── Resolviendo el examen ─────────

function renderizarExamenActivo() {
    document.getElementById('titulo-examen-activo').textContent = examenActual.titulo;
    document.getElementById('meta-examen-activo').textContent =
        `${examenActual.preguntas.length} preguntas · Aprobación: ${examenActual.porcentaje}%`;

    // Feature 16: inicializar el contador de respondidas
    var contadorEl = document.getElementById('contador-respuestas');
    if (contadorEl) {
        contadorEl.textContent = '0 / ' + examenActual.preguntas.length + ' respondidas';
    }

    // Feature 22: resetear boton de pausa
    var btnPausa = document.getElementById('btn-pausa');
    if (btnPausa) btnPausa.textContent = '⏸ Pausar';

    const cuerpo = document.getElementById('cuerpo-examen');
    cuerpo.innerHTML = examenActual.preguntas.map((pregunta, indicePregunta) => `
        <div class="elemento-pregunta">
            <div class="numero-pregunta">Pregunta ${indicePregunta + 1} de ${examenActual.preguntas.length}</div>
            <div class="texto-pregunta">${escaparHtml(pregunta.texto)}</div>
            ${pregunta.respuestas.map((respuesta, indiceRespuesta) => `
                <div class="opcion-respuesta" id="opcion_${indicePregunta}_${indiceRespuesta}"
                     data-pregunta="${indicePregunta}" data-respuesta="${indiceRespuesta}">
                    <input type="radio" name="preg_${indicePregunta}">
                    <div class="circulo-opcion"></div>
                    <span>${escaparHtml(respuesta.texto)}</span>
                </div>
            `).join('')}
        </div>
    `).join('') + `<button class="btn-terminar" id="btn-terminar-examen">Terminar examen</button>`;

    cuerpo.querySelectorAll('.opcion-respuesta').forEach(opcion => {
        opcion.addEventListener('click', () => {
            elegirRespuesta(Number(opcion.dataset.pregunta), Number(opcion.dataset.respuesta));
        });
    });
    document.getElementById('btn-terminar-examen').addEventListener('click', terminarExamen);

    mostrarVista('vista-resolviendo');
    iniciarCronometro(examenActual.tiempo * 60);
}

function elegirRespuesta(indicePregunta, indiceRespuesta) {
    const pregunta = examenActual.preguntas[indicePregunta];
    pregunta.respuestas.forEach((_, indice) => {
        document.getElementById(`opcion_${indicePregunta}_${indice}`)?.classList.remove('seleccionada');
    });
    document.getElementById(`opcion_${indicePregunta}_${indiceRespuesta}`)?.classList.add('seleccionada');
    respuestasElegidas[indicePregunta] = indiceRespuesta;

    // Feature 16: actualizar contador de respondidas
    var respondidas = Object.keys(respuestasElegidas).length;
    var total = examenActual.preguntas.length;
    var contadorEl = document.getElementById('contador-respuestas');
    if (contadorEl) {
        contadorEl.textContent = respondidas + ' / ' + total + ' respondidas';
    }
}

function iniciarCronometro(segundos) {
    detenerCronometro();
    tiempoRestante = segundos;
    totalSegundos = segundos;
    actualizarReloj();

    // Feature 8: resetear barra al inicio
    var barraTiempo = document.getElementById('barra-tiempo');
    if (barraTiempo) {
        barraTiempo.style.width = '100%';
        barraTiempo.style.background = '#6366f1';
    }

    cronometro = setInterval(() => {
        tiempoRestante--;
        if (tiempoRestante <= 60) document.getElementById('reloj-examen').classList.add('advertencia');
        actualizarReloj();

        // Feature 8: actualizar barra de progreso
        var barra = document.getElementById('barra-tiempo');
        if (barra) {
            var porcentajeTiempo = (tiempoRestante / totalSegundos) * 100;
            barra.style.width = porcentajeTiempo + '%';
            if (porcentajeTiempo < 20) {
                barra.style.background = '#ef4444';
            }
        }

        if (tiempoRestante <= 0) terminarExamen();
    }, 1000);
}

function detenerCronometro() {
    if (cronometro) {
        clearInterval(cronometro);
        cronometro = null;
    }
}

function actualizarReloj() {
    const minutos = Math.floor(tiempoRestante / 60).toString().padStart(2, '0');
    const segundos = (tiempoRestante % 60).toString().padStart(2, '0');
    document.getElementById('reloj-examen').textContent = `${minutos}:${segundos}`;
}

// Feature 22: pausar y reanudar el cronometro
function togglePausa() {
    if (pausado) {
        // reanudar el cronometro
        cronometro = setInterval(function() {
            tiempoRestante--;
            if (tiempoRestante <= 60) document.getElementById('reloj-examen').classList.add('advertencia');
            actualizarReloj();

            var barra = document.getElementById('barra-tiempo');
            if (barra) {
                var pct = (tiempoRestante / totalSegundos) * 100;
                barra.style.width = pct + '%';
                if (pct < 20) barra.style.background = '#ef4444';
            }

            if (tiempoRestante <= 0) terminarExamen();
        }, 1000);
        pausado = false;
        document.getElementById('btn-pausa').textContent = '⏸ Pausar';
    } else {
        clearInterval(cronometro);
        cronometro = null;
        pausado = true;
        document.getElementById('btn-pausa').textContent = '▶ Reanudar';
    }
}

// ───────── Resultado ─────────

function terminarExamen() {
    if (!examenActual) return;

    // Feature 17: advertencia si hay preguntas sin responder (solo si el tiempo no se agoto)
    if (tiempoRestante > 0) {
        var sinResponder = examenActual.preguntas.length - Object.keys(respuestasElegidas).length;
        if (sinResponder > 0) {
            var seguir = confirm('Tienes ' + sinResponder + ' pregunta(s) sin responder. ¿Seguro que quieres terminar?');
            if (!seguir) return;
        }
    }

    detenerCronometro();

    let aciertos = 0;
    examenActual.preguntas.forEach((pregunta, indicePregunta) => {
        const indiceElegido = respuestasElegidas[indicePregunta];
        const indiceCorrecta = pregunta.respuestas.findIndex(r => r.correcta);
        if (indiceElegido !== undefined && indiceElegido === indiceCorrecta) aciertos++;
    });

    const total = examenActual.preguntas.length;
    const porcentaje = total ? Math.round((aciertos / total) * 100) : 0;
    const aprobado = porcentaje >= Number(examenActual.porcentaje);

    // Feature 6: contar intentos por estudiante
    var intentos = JSON.parse(localStorage.getItem('intentos')) || {};
    var claveIntento = examenActual.codigo + '_' + idEstudiante;
    intentos[claveIntento] = (intentos[claveIntento] || 0) + 1;
    localStorage.setItem('intentos', JSON.stringify(intentos));

    // Feature 4: guardar en historial
    var historial = JSON.parse(localStorage.getItem('resultados')) || [];
    historial.push({
        nombre: nombreEstudiante,
        identificacion: idEstudiante,
        examen: examenActual.titulo,
        codigo: examenActual.codigo,
        porcentaje: porcentaje,
        aprobado: aprobado,
        fecha: new Date().toLocaleDateString('es-CO')
    });
    localStorage.setItem('resultados', JSON.stringify(historial));

    const elementoPuntuacion = document.getElementById('puntuacion-resultado');
    elementoPuntuacion.textContent = porcentaje + '%';
    elementoPuntuacion.className = 'puntuacion-resultado ' + (aprobado ? 'aprobado' : 'reprobado');

    const elementoEstado = document.getElementById('estado-resultado');
    elementoEstado.textContent = aprobado ? '¡Examen aprobado!' : 'Examen no aprobado';
    elementoEstado.className = 'estado-resultado ' + (aprobado ? 'aprobado' : 'reprobado');

    document.getElementById('info-resultado').textContent =
        `${nombreEstudiante} · Identificación: ${idEstudiante}\n` +
        `${aciertos} de ${total} respuestas correctas. Se requiere ${examenActual.porcentaje}% para aprobar.\n` +
        `Intento número: ${intentos[claveIntento]}`;

    document.getElementById('reloj-examen').classList.remove('advertencia');

    // Feature 24: resaltar respuestas correctas e incorrectas
    examenActual.preguntas.forEach(function(pregunta, i) {
        var correcta = pregunta.respuestas.findIndex(function(r) { return r.correcta; });
        var elegida = respuestasElegidas[i];
        var opcionCorrecta = document.getElementById('opcion_' + i + '_' + correcta);
        if (opcionCorrecta) opcionCorrecta.style.background = '#dcfce7';
        if (elegida !== undefined && elegida !== correcta) {
            var opcionMala = document.getElementById('opcion_' + i + '_' + elegida);
            if (opcionMala) opcionMala.style.background = '#fee2e2';
        }
    });

    // Feature 24: esperar 2 segundos para que vea las respuestas resaltadas
    setTimeout(function() { mostrarVista('vista-resultado'); }, 2000);
}

function volverAlListado() {
    examenActual = null;
    respuestasElegidas = {};
    renderizarExamenes();
    mostrarVista('vista-listado');
}

// Feature 5: descargar resultado como CSV
function descargarCSV() {
    var cabecera = 'Nombre,Identificacion,Examen,Porcentaje,Aprobado,Fecha\n';
    var porcentajeActual = document.getElementById('puntuacion-resultado').textContent;
    var aprobadoTexto = document.getElementById('estado-resultado').textContent.includes('aprobado') ? 'Si' : 'No';
    var fila = nombreEstudiante + ',' + idEstudiante + ',' + examenActual.titulo + ',' + porcentajeActual + ',' + aprobadoTexto + ',' + new Date().toLocaleDateString('es-CO');
    var contenido = cabecera + fila;
    var blob = new Blob([contenido], { type: 'text/csv' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'resultado.csv';
    a.click();
}

// ───────── Modo oscuro ─────────

// Feature 1: cargar tema guardado
var temaGuardado = localStorage.getItem('tema');
if (temaGuardado === 'oscuro') {
    document.body.classList.add('oscuro');
}

function toggleOscuro() {
    document.body.classList.toggle('oscuro');
    var tema = document.body.classList.contains('oscuro') ? 'oscuro' : 'claro';
    localStorage.setItem('tema', tema);
}

// ───────── Inicio ─────────

document.addEventListener('DOMContentLoaded', () => {
    renderizarExamenes();
    document.getElementById('btn-cerrar-modal').addEventListener('click', cerrarModalEstudiante);
    document.getElementById('btn-comenzar-examen').addEventListener('click', comenzarExamen);
    document.getElementById('btn-volver-listado').addEventListener('click', volverAlListado);

    // Feature 2: busqueda de examenes
    var buscarEl = document.getElementById('buscar-examen');
    if (buscarEl) {
        buscarEl.addEventListener('input', function() { renderizarExamenes(this.value); });
    }
});
