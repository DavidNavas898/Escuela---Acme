// cargar tema guardado
var temaHistorial = localStorage.getItem('tema');
if (temaHistorial === 'oscuro') {
    document.body.classList.add('oscuro');
}

function toggleOscuro() {
    document.body.classList.toggle('oscuro');
    var tema = document.body.classList.contains('oscuro') ? 'oscuro' : 'claro';
    localStorage.setItem('tema', tema);
}

// Feature 18: limpiar historial
function limpiarHistorial() {
    var confirmar = confirm("¿Seguro que quieres borrar todo el historial?");
    if (confirmar) {
        localStorage.removeItem("resultados");
        location.reload();
    }
}

// guarda todos los resultados para no leer localStorage en cada filtro
var todosLosResultados = JSON.parse(localStorage.getItem("resultados")) || [];

// cargar y mostrar historial con filtros aplicados
function cargarHistorial() {
    var resultados = obtenerResultadosFiltrados();
    var contenedor = document.getElementById("contenedor-historial");

    actualizarContador(resultados.length, todosLosResultados.length);

    if (resultados.length === 0) {
        contenedor.innerHTML = '<p class="sin-resultados">No hay resultados que coincidan con los filtros.</p>';
        return;
    }

    var filas = "";
    for (var i = 0; i < resultados.length; i++) {
        var r = resultados[i];
        var badgeClass = r.aprobado ? "badge-aprobado" : "badge-reprobado";
        var badgeTexto = r.aprobado ? "Aprobado" : "Reprobado";
        filas += "<tr>";
        filas += "<td>" + r.nombre + "</td>";
        filas += "<td>" + r.identificacion + "</td>";
        filas += "<td>" + r.examen + "</td>";
        filas += "<td>" + r.codigo + "</td>";
        filas += "<td>" + r.porcentaje + "%</td>";
        filas += "<td><span class='" + badgeClass + "'>" + badgeTexto + "</span></td>";
        filas += "<td>" + r.fecha + "</td>";
        filas += "</tr>";
    }

    contenedor.innerHTML = '<table class="tabla-historial">' +
        '<thead><tr>' +
        '<th>Nombre</th>' +
        '<th>Identificación</th>' +
        '<th>Examen</th>' +
        '<th>Código</th>' +
        '<th>Porcentaje</th>' +
        '<th>Estado</th>' +
        '<th>Fecha</th>' +
        '</tr></thead>' +
        '<tbody>' + filas + '</tbody>' +
        '</table>';
}

// aplica todos los filtros activos y devuelve el array resultante
function obtenerResultadosFiltrados() {
    var textoBusqueda = document.getElementById("filtro-busqueda").value.toLowerCase();
    var estadoFiltro = document.getElementById("filtro-estado").value;
    var codigoFiltro = document.getElementById("filtro-codigo").value;
    var ordenFiltro = document.getElementById("filtro-orden").value;

    var lista = [];

    for (var i = 0; i < todosLosResultados.length; i++) {
        var r = todosLosResultados[i];
        var pasaBusqueda = true;
        var pasaEstado = true;
        var pasaCodigo = true;

        // filtro por nombre o identificacion
        if (textoBusqueda) {
            var enNombre = r.nombre.toLowerCase().includes(textoBusqueda);
            var enId = r.identificacion.toString().toLowerCase().includes(textoBusqueda);
            if (!enNombre && !enId) {
                pasaBusqueda = false;
            }
        }

        // filtro por estado aprobado/reprobado
        if (estadoFiltro === "aprobado" && !r.aprobado) {
            pasaEstado = false;
        }
        if (estadoFiltro === "reprobado" && r.aprobado) {
            pasaEstado = false;
        }

        // filtro por codigo de examen
        if (codigoFiltro && r.codigo !== codigoFiltro) {
            pasaCodigo = false;
        }

        if (pasaBusqueda && pasaEstado && pasaCodigo) {
            lista.push(r);
        }
    }

    // ordenar la lista segun el criterio elegido
    lista.sort(function(a, b) {
        if (ordenFiltro === "fecha-desc") {
            // mas reciente primero — compara strings de fecha dd/mm/yyyy
            return compararFechas(b.fecha, a.fecha);
        }
        if (ordenFiltro === "fecha-asc") {
            return compararFechas(a.fecha, b.fecha);
        }
        if (ordenFiltro === "porcentaje-desc") {
            return b.porcentaje - a.porcentaje;
        }
        if (ordenFiltro === "porcentaje-asc") {
            return a.porcentaje - b.porcentaje;
        }
        if (ordenFiltro === "nombre-az") {
            if (a.nombre < b.nombre) return -1;
            if (a.nombre > b.nombre) return 1;
            return 0;
        }
        return 0;
    });

    return lista;
}

// convierte "dd/mm/yyyy" a numero comparable
function compararFechas(fechaA, fechaB) {
    var parA = fechaA.split("/");
    var parB = fechaB.split("/");
    // formato yyyy mm dd para que sort funcione bien
    var numA = Number(parA[2] + parA[1] + parA[0]);
    var numB = Number(parB[2] + parB[1] + parB[0]);
    return numA - numB;
}

// actualiza el texto "Mostrando X de Y resultados"
function actualizarContador(visible, total) {
    var el = document.getElementById("contador-historial");
    if (el) {
        el.textContent = "Mostrando " + visible + " de " + total + " resultados";
    }
}

// llena el select de codigos con los que existen en el historial
function poblarSelectCodigos() {
    var select = document.getElementById("filtro-codigo");
    var codigos = [];

    for (var i = 0; i < todosLosResultados.length; i++) {
        var cod = todosLosResultados[i].codigo;
        if (codigos.indexOf(cod) === -1) {
            codigos.push(cod);
        }
    }

    codigos.sort();

    for (var j = 0; j < codigos.length; j++) {
        var option = document.createElement("option");
        option.value = codigos[j];
        option.textContent = codigos[j];
        select.appendChild(option);
    }
}

function limpiarFiltros() {
    document.getElementById("filtro-busqueda").value = "";
    document.getElementById("filtro-estado").value = "";
    document.getElementById("filtro-codigo").value = "";
    document.getElementById("filtro-orden").value = "fecha-desc";
    cargarHistorial();
}

document.addEventListener('DOMContentLoaded', function() {
    poblarSelectCodigos();
    cargarHistorial();

    // cerrar sesion con confirmacion
    var btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', function() {
            var confirmar = confirm('¿Seguro que quieres cerrar sesión?');
            if (confirmar) {
                sessionStorage.removeItem('sesionActiva');
                window.location.href = 'login.html';
            }
        });
    }

    // escuchar cambios en todos los filtros
    document.getElementById("filtro-busqueda").addEventListener("input", cargarHistorial);
    document.getElementById("filtro-estado").addEventListener("change", cargarHistorial);
    document.getElementById("filtro-codigo").addEventListener("change", cargarHistorial);
    document.getElementById("filtro-orden").addEventListener("change", cargarHistorial);
});
