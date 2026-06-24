// cargar tema guardado al entrar al login
var temaLogin = localStorage.getItem('tema');
if (temaLogin === 'oscuro') {
    document.body.classList.add('oscuro');
}

function toggleOscuro() {
    document.body.classList.toggle('oscuro');
    var tema = document.body.classList.contains('oscuro') ? 'oscuro' : 'claro';
    localStorage.setItem('tema', tema);
}

// Feature 13: toggle contraseña en login
function togglePassword() {
    var input = document.getElementById("password");
    if (input.type === "password") {
        input.type = "text";
    } else {
        input.type = "password";
    }
}
