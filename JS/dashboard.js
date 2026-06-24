const sesion = JSON.parse(sessionStorage.getItem('sesionActiva')) || null;
if (!sesion || !sesion.logueado) {
    window.location.href = 'login.html';
}

// Feature 1: cargar tema guardado
var temaDash = localStorage.getItem('tema');
if (temaDash === 'oscuro') {
    document.body.classList.add('oscuro');
}

function toggleOscuro() {
    document.body.classList.toggle('oscuro');
    var tema = document.body.classList.contains('oscuro') ? 'oscuro' : 'claro';
    localStorage.setItem('tema', tema);
}

document.addEventListener('DOMContentLoaded', () => {
    const saludo = document.getElementById('saludo-usuario');
    if (saludo && sesion) {
        const rol = sesion.cargo === 'administrativo' ? 'Administrador' : 'Docente';
        saludo.textContent = `Sesión iniciada como ${rol}`;
    }

    // Feature 20: mostrar nombre del usuario logueado
    if (sesion && sesion.nombre) {
        var headerUser = document.querySelector('.header-username');
        if (headerUser) headerUser.textContent = sesion.nombre;
    }

    // Feature 23: badge de cargo en el header
    var badge = document.getElementById('badge-cargo');
    if (badge && sesion) {
        badge.textContent = sesion.cargo === 'administrativo' ? 'Admin' : 'Docente';
        badge.style.background = sesion.cargo === 'administrativo' ? '#6366f1' : '#22c55e';
        badge.style.color = 'white';
        badge.style.padding = '2px 8px';
        badge.style.borderRadius = '999px';
        badge.style.fontSize = '0.7rem';
    }

    // Feature 25: estadisticas en el portal admin
    var examenes = JSON.parse(localStorage.getItem('examenes')) || [];
    var usuarios = JSON.parse(localStorage.getItem('usuarios')) || [];
    var resultados = JSON.parse(localStorage.getItem('resultados')) || [];

    var statExamenes = document.getElementById('stat-examenes');
    var statUsuarios = document.getElementById('stat-usuarios');
    var statIntentos = document.getElementById('stat-intentos');

    if (statExamenes) statExamenes.textContent = examenes.length;
    if (statUsuarios) statUsuarios.textContent = usuarios.length;
    if (statIntentos) statIntentos.textContent = resultados.length;

    // Feature 12: cerrar sesion con confirmacion
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            var confirmar = confirm('¿Seguro que quieres cerrar sesión?');
            if (confirmar) {
                sessionStorage.removeItem('sesionActiva');
                window.location.href = 'login.html';
            }
        });
    }
});
