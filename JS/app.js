(function verificarSesion(){
    const sesion = JSON.parse(sessionStorage.getItem('sesionActiva')) || null;
    if (!sesion || !sesion.logueado) {
        window.location.href = 'login.html';
    }
})();

let usuarioDB = JSON.parse(localStorage.getItem("usuarios")) || [];
const botonFormulario = document.getElementById("main-container-bottom-form");

// Feature 10: variables de paginacion
var paginaActual = 1;
var POR_PAGINA = 5;

// Feature 1: cargar tema guardado
var temaGuardadoApp = localStorage.getItem('tema');
if (temaGuardadoApp === 'oscuro') {
    document.body.classList.add('oscuro');
}

function toggleOscuro() {
    document.body.classList.toggle('oscuro');
    var tema = document.body.classList.contains('oscuro') ? 'oscuro' : 'claro';
    localStorage.setItem('tema', tema);
}

// Feature 20: mostrar nombre del usuario logueado
var sesionApp = JSON.parse(sessionStorage.getItem('sesionActiva'));
if (sesionApp && sesionApp.nombre) {
    var elUsername = document.querySelector('.header-username');
    if (elUsername) elUsername.textContent = sesionApp.nombre;
}

function crearUsuario(){
    if(!validarFormulario()){
        return;
    }

    if(!camposRepetidos()){
        return;
    }

    const usuario = {
        id: document.getElementById("cedula").value,
        name: document.getElementById("name").value,
        email: document.getElementById("email").value,
        telefono: document.getElementById("telefono").value,
        cargo: document.getElementById("cargo").value,
        password: document.getElementById("password").value
    };

    usuarioDB.push(usuario);
    guardarUsuarios();
    // refrescar lista paginada
    paginaActual = Math.ceil(usuarioDB.length / POR_PAGINA);
    renderizarPagina();

    document.querySelector(".users-top p").textContent = `${usuarioDB.length} registros`;
}

function validarFormulario(){
    const campos = [
        {input: document.getElementById("cedula"), error: document.getElementById("error-cedula"), mensaje: "*La cedula es obligatoria"},
        {input: document.getElementById("name"), error: document.getElementById("error-name"), mensaje: "*El nombre es obligatorio"},
        {input: document.getElementById("email"), error: document.getElementById("error-email"), mensaje: "*El email es obligatorio"},
        {input: document.getElementById("telefono"), error: document.getElementById("error-telefono"), mensaje: "*El telefono es obligatorio"},
        {input: document.getElementById("password"), error: document.getElementById("error-password"), mensaje: "*La contraseña es obligatoria"},
    ];

    let valido = true;

    campos.forEach(p => {
        if(!p.input.value.trim()){
            p.input.classList.add("inputError");
            p.error.textContent = p.mensaje;
            valido = false;
        } else {
            p.input.classList.remove("inputError");
            p.error.textContent = "";
        }
    });

    const password = document.getElementById("password");
    const errorPassword = document.getElementById("error-password");

    if(password.value.length < 8){
        password.classList.add("inputError");
        errorPassword.textContent = "*La contraseña debe tener mínimo 8 caracteres";
        valido = false;
    }

    // Feature 9: validacion de contraseña fuerte
    var regexPassword = /^(?=.*[A-Z])(?=.*[0-9]).{8,}$/;
    if (password.value.length >= 8 && !regexPassword.test(password.value)) {
        password.classList.add("inputError");
        errorPassword.textContent = "*La contraseña debe tener mínimo 8 caracteres, una mayúscula y un número";
        valido = false;
    }

    return valido;
}

function camposRepetidos(){
    const cedula = document.getElementById("cedula");
    const errorCedula = document.getElementById("error-cedula");

    const existe = usuarioDB.some(usuario => usuario.id === cedula.value);

    if(existe){
        cedula.classList.add("inputError");
        errorCedula.textContent = "La cedula ya existe";
        return false;
    }

    cedula.classList.remove("inputError");
    errorCedula.textContent = "";
    return true;
}

function eliminarUsuario(tarjeta, id){
    if(!confirm("¿Seguro que deseas eliminar este usuario?")) return;

    tarjeta.remove();

    usuarioDB = usuarioDB.filter(usuario => usuario.id != id);
    guardarUsuarios();

    document.querySelector(".users-top p").textContent = `${usuarioDB.length} registros`;
}

function editarUsuario(tarjeta, usuario){
    document.getElementById("cedula").value = usuario.id;
    document.getElementById("name").value = usuario.name;
    document.getElementById("email").value = usuario.email;
    document.getElementById("telefono").value = usuario.telefono;
    document.getElementById("password").value = usuario.password;
    document.getElementById("cargo").value = usuario.cargo;

    const botonActualizar = document.createElement("button");
    botonActualizar.classList.add("azul");
    botonActualizar.textContent = "Actualizar";

    const botonCrear = document.getElementById("crear");
    botonCrear.classList.add("esconder");

    const botonLimpiar = document.getElementById("limpiar");
    botonLimpiar.setAttribute("onclick", "locationReload()");
    botonLimpiar.textContent = "Cancelar Edicion";

    const botonActualizarExistente = botonFormulario.querySelector(".azul");
    if(botonActualizarExistente) botonActualizarExistente.remove();

    botonFormulario.append(botonActualizar);

    botonActualizar.addEventListener("click", () => {
        if(!validarFormulario()){
            return;
        }

        let nuevoNombre = document.getElementById("name").value;
        let nuevoEmail = document.getElementById("email").value;
        let nuevoTelefono = document.getElementById("telefono").value;
        let nuevoCargo = document.getElementById("cargo").value;

        usuario.name = nuevoNombre;
        usuario.email = nuevoEmail;
        usuario.telefono = nuevoTelefono;
        usuario.cargo = nuevoCargo;

        guardarUsuarios();

        let campos = tarjeta.querySelectorAll("h6");
        campos[1].textContent = "Nombre: " + nuevoNombre;
        campos[2].textContent = "Correo: " + nuevoEmail;
        campos[3].textContent = "Teléfono: " + nuevoTelefono;

        const badgeExistente = campos[4].querySelector(".badge");
        if(badgeExistente){
            badgeExistente.textContent = nuevoCargo.charAt(0).toUpperCase() + nuevoCargo.slice(1);
            badgeExistente.className = `badge badge-${nuevoCargo}`;
        }
    });
}

function limpiarFormulario(){
    document.getElementById("cedula").value = "";
    document.getElementById("name").value = "";
    document.getElementById("email").value = "";
    document.getElementById("telefono").value = "";
    document.getElementById("password").value = "";
    document.getElementById("cargo").value = "administrativo";
    document.querySelectorAll(".inputError").forEach(el => el.classList.remove("inputError"));
    document.querySelectorAll(".error").forEach(el => el.textContent = "");
}

function locationReload(){
    location.reload();
}

function mostrarTarjeta(usuario){
    const resultado = document.getElementById("resultado");
    const tarjeta = document.createElement("div");
    const divBotones = document.createElement("div");

    const identificacion = document.createElement("h6");
    identificacion.textContent = `Cédula: ${usuario.id}`;

    const nombre = document.createElement("h6");
    nombre.textContent = `Nombre: ${usuario.name}`;

    const correo = document.createElement("h6");
    correo.textContent = `Correo: ${usuario.email}`;

    const tel = document.createElement("h6");
    tel.textContent = `Teléfono: ${usuario.telefono}`;

    const cargoTitulo = document.createElement("h6");
    const badge = document.createElement("span");
    badge.textContent = usuario.cargo.charAt(0).toUpperCase() + usuario.cargo.slice(1);
    badge.classList.add("badge", `badge-${usuario.cargo}`);
    cargoTitulo.textContent = "Cargo: ";
    cargoTitulo.appendChild(badge);

    const editar = document.createElement("button");
    editar.textContent = "Editar";
    editar.classList.add("edit");
    editar.addEventListener("click", () => {
        editarUsuario(tarjeta, usuario);
    });

    const eliminar = document.createElement("button");
    eliminar.textContent = "Eliminar";
    eliminar.classList.add("delete");
    eliminar.addEventListener("click", () => {
        eliminarUsuario(tarjeta, usuario.id);
    });

    divBotones.append(editar, eliminar);
    divBotones.classList.add("botones");
    tarjeta.append(identificacion, nombre, correo, tel, cargoTitulo, divBotones);

    tarjeta.classList.add("tarjeta-usuario");
    resultado.append(tarjeta);
}

function guardarUsuarios() {
    localStorage.setItem("usuarios", JSON.stringify(usuarioDB));
}

// Feature 12: cerrar sesion con confirmacion
function cerrarSesion(){
    var confirmar = confirm("¿Seguro que quieres cerrar sesión?");
    if (confirmar) {
        sessionStorage.removeItem("sesionActiva");
        window.location.href = "login.html";
    }
}

// Feature 3: buscar usuario por nombre o correo
function buscarUsuario() {
    var texto = document.getElementById("buscar-usuario").value.toLowerCase();
    var resultado = document.getElementById("resultado");
    resultado.innerHTML = "";
    for (var i = 0; i < usuarioDB.length; i++) {
        var u = usuarioDB[i];
        if (u.name.toLowerCase().includes(texto) || u.email.toLowerCase().includes(texto)) {
            mostrarTarjeta(u);
        }
    }
}

// Feature 14: ordenar usuarios por campo
function ordenarPor(campo) {
    usuarioDB.sort(function(a, b) {
        if (a[campo] < b[campo]) return -1;
        if (a[campo] > b[campo]) return 1;
        return 0;
    });
    document.getElementById("resultado").innerHTML = "";
    for (var i = 0; i < usuarioDB.length; i++) {
        mostrarTarjeta(usuarioDB[i]);
    }
}

// Feature 10: paginacion
function renderizarPagina() {
    var resultado = document.getElementById("resultado");
    resultado.innerHTML = "";
    var inicio = (paginaActual - 1) * POR_PAGINA;
    var fin = inicio + POR_PAGINA;
    var pagina = usuarioDB.slice(inicio, fin);
    for (var i = 0; i < pagina.length; i++) {
        mostrarTarjeta(pagina[i]);
    }
    var infoEl = document.getElementById("pagina-info");
    if (infoEl) infoEl.textContent = "Página " + paginaActual + " de " + Math.ceil(usuarioDB.length / POR_PAGINA);
}

function paginaAnterior() {
    if (paginaActual > 1) {
        paginaActual--;
        renderizarPagina();
    }
}

function paginaSiguiente() {
    var totalPaginas = Math.ceil(usuarioDB.length / POR_PAGINA);
    if (paginaActual < totalPaginas) {
        paginaActual++;
        renderizarPagina();
    }
}

// Feature 13: mostrar/ocultar contraseña
function togglePassword() {
    var input = document.getElementById("password");
    if (input.type === "password") {
        input.type = "text";
    } else {
        input.type = "password";
    }
}

// cargar lista inicial paginada
renderizarPagina();

document.querySelector(".users-top p").textContent =
`${usuarioDB.length} registros`;
