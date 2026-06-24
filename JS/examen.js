(function verificarSesion(){
    const sesion = JSON.parse(sessionStorage.getItem('sesionActiva')) || null;
    if (!sesion || !sesion.logueado) {
        window.location.href = 'login.html';
    }
})();

let examenesDB = JSON.parse(localStorage.getItem("examenes")) || [];
let contadorPreguntas = 1;
let codigoEditando = null;

// Feature 11: variables de paginacion de examenes
var paginaExamen = 1;
var POR_PAGINA_EXAMEN = 5;

// Feature 1: cargar tema guardado
var temaExamen = localStorage.getItem('tema');
if (temaExamen === 'oscuro') {
    document.body.classList.add('oscuro');
}

function toggleOscuro() {
    document.body.classList.toggle('oscuro');
    var tema = document.body.classList.contains('oscuro') ? 'oscuro' : 'claro';
    localStorage.setItem('tema', tema);
}

// cargar lista inicial
renderizarPaginaExamenes();

function crearExamen(){
    let bancoPreguntas = [];

    const preguntas = document.querySelectorAll(".main-container-questions-card");

    if (preguntas.length < 1) {
        alert("El examen debe tener al menos una preguntas.");
        return;
    }

    if(!validarExamen()){
        return;
    }

    if (!validarRespuestas()) {
        return;
    }

    if(!validarCheckbox()){
        return;
    }

    if(!validarInputs()){
        return;
    }

    if(!camposRepetidos()){
        return;
    }

    document.querySelectorAll(".main-container-questions-card").forEach(tarjeta => {
        const textoPregunta = tarjeta.querySelector(".pregunta-text").value;

        let respuestas = [];

        tarjeta.querySelectorAll(".main-container-questions-card-options").forEach(opcion => {
            respuestas.push({
                texto: opcion.querySelector(".check-text").value,
                correcta: opcion.querySelector(".check-question").checked
            });
        });

        bancoPreguntas.push({
            texto: textoPregunta,
            respuestas: respuestas
        });
    });

    const examen = {
        codigo: document.getElementById("codigo").value,
        titulo: document.getElementById("titulo").value,
        tiempo: document.getElementById("tiempo").value,
        porcentaje: document.getElementById("porcentaje").value,
        descripcion: document.getElementById("descripcion").value,
        preguntas: bancoPreguntas,
        // Feature 7: guardar limite de intentos
        maxIntentos: Number(document.getElementById("maxIntentos").value) || 0
    };

    examenesDB.push(examen);
    guardarExamen();
    // ir a ultima pagina donde quedo el nuevo examen
    paginaExamen = Math.ceil(examenesDB.length / POR_PAGINA_EXAMEN);
    renderizarPaginaExamenes();
}

function validarExamen(){
    const campos = [
        {input: document.getElementById("codigo"), error: document.getElementById("error-codigo"), mensaje: "*El codigo del examen es obligatorio"},
        {input: document.getElementById("titulo"), error: document.getElementById("error-titulo"), mensaje: "*El titulo del examen es obligatorio"},
        {input: document.getElementById("tiempo"), error: document.getElementById("error-tiempo"), mensaje: "*El tiempo para el examen es obligatorio"},
        {input: document.getElementById("porcentaje"), error: document.getElementById("error-porcentaje"), mensaje: "*El porcentaje es obligatorio"},
        {input: document.getElementById("descripcion"), error: document.getElementById("error-descripcion"), mensaje: "*La descripcion es obligatoria"},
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

    const porcentaje = Number(document.getElementById("porcentaje").value);

    if(porcentaje < 0 || porcentaje > 100){
        document.getElementById("error-porcentaje").textContent = "El porcentaje debe estar entre 0 y 100";
        valido = false;
    }

    const tiempo = Number(document.getElementById("tiempo").value);

    if(tiempo <= 0){
        document.getElementById("error-tiempo").textContent = "El tiempo debe ser mayor a 0";
        valido = false;
    }

    return valido;
}

function limpiarFormulario(){
    document.getElementById("codigo").value = "";
    document.getElementById("titulo").value = "";
    document.getElementById("tiempo").value = "";
    document.getElementById("porcentaje").value = "";
    document.getElementById("descripcion").value = "";
    document.getElementById("maxIntentos").value = "";

    document.querySelectorAll(".pregunta-text").forEach(input => {
        input.value = "";
    });

    document.querySelectorAll(".check-text").forEach(input => {
        input.value = "";
    });

    document.querySelectorAll(".check-question").forEach(check => {
        check.checked = false;
    });

    document.getElementById("contenedor-preguntas").innerHTML = "";
    contadorPreguntas = 1;

    // Feature 21: actualizar estado del boton crear
    actualizarBotonCrear();
}

function camposRepetidos(){
    const codigo = document.getElementById("codigo");
    const errorCodigo = document.getElementById("error-codigo");

    const existe = examenesDB.some(e => e.codigo === codigo.value);

    if(existe){
        codigo.classList.add("inputError");
        errorCodigo.textContent = "El codigo del examen ya existe";
        return false;
    }

    codigo.classList.remove("inputError");
    errorCodigo.textContent = "";
    return true;
}

function mostrarTarjeta(examen){
    const examenes = document.getElementById("examenes");
    const tarjeta = document.createElement("div");
    const divBotones = document.createElement("div");

    const codigo = document.createElement("h6");
    codigo.textContent = `Codigo: ${examen.codigo}`;

    const titulo = document.createElement("h6");
    titulo.textContent = `Titulo: ${examen.titulo}`;

    const tiempo = document.createElement("h6");
    tiempo.textContent = `Tiempo: ${examen.tiempo} min`;

    const porcentaje = document.createElement("h6");
    porcentaje.textContent = `Porcentaje: ${examen.porcentaje}%`;

    const descripcion = document.createElement("h6");
    descripcion.textContent = `Descripcion: ${examen.descripcion}`;

    const editar = document.createElement("button");
    editar.textContent = "Editar";
    editar.classList.add("edit");
    editar.addEventListener("click", () => {
        editarExamen(examen);
    });

    const eliminar = document.createElement("button");
    eliminar.textContent = "Eliminar";
    eliminar.classList.add("delete");
    eliminar.addEventListener("click", () => {
        eliminarExamen(tarjeta, examen.codigo);
    });

    divBotones.append(editar, eliminar);
    divBotones.classList.add("botones");
    tarjeta.append(codigo, titulo, tiempo, porcentaje, descripcion, divBotones);

    tarjeta.classList.add("tarjeta-usuario");
    examenes.append(tarjeta);

    document.querySelector(".users-top p").textContent =
    `${examenesDB.length} registros`;
}

function agregarPreguntas() {
    const contenedor = document.getElementById("contenedor-preguntas");

    const tarjeta = document.createElement("div");
    tarjeta.classList.add("main-container-questions-card");

    tarjeta.innerHTML = `
        <div class="main-container-questions-card-title">
            <h6>Pregunta ${contadorPreguntas}</h6>
            <button type="button" class="delete">Eliminar</button>
        </div>

        <div class="main-container-questions-card-text">
            <input type="text" placeholder="Texto de la pregunta..." class="pregunta-text">
        </div>

         <div class="main-container-questions-card-container-questions">
            <section>
                <div class="main-container-questions-card-options">
                    <input type="radio" name= "pregunta-${contadorPreguntas}" class="check-question">
                    <input type="text" class="check-text" placeholder="Escribe la pregunta aqui">
                    <button>Quitar</button>
                </div>

                <div class="main-container-questions-card-options">
                    <input type="radio" name= "pregunta-${contadorPreguntas}" class="check-question">
                    <input type="text" class="check-text" placeholder="Escribe la pregunta aqui">
                    <button>Quitar</button>
                </div>

                <div class="main-container-questions-card-options">
                    <input type="radio" name= "pregunta-${contadorPreguntas}" class="check-question">
                    <input type="text" class="check-text" placeholder="Escribe la pregunta aqui">
                    <button>Quitar</button>
                </div>
                <div class="main-container-questions-card-container-questions-button">
                    <button type="button">Agregar respuesta</button>
                </div>
            </section>
        </div>
    `;

    contenedor.append(tarjeta);

    const botonEliminar = tarjeta.querySelector(".main-container-questions-card-title button");

    botonEliminar.addEventListener("click", () => {
        const preguntas = document.querySelectorAll(".main-container-questions-card");

        if(preguntas.length <= 1){
            alert("El examen debe tener al menos una pregunta");
            return;
        }

        tarjeta.remove();
        actualizarNumeracion();
        // Feature 21: actualizar boton al eliminar pregunta
        actualizarBotonCrear();
    });

    configurarBotonesQuitar(tarjeta);

    const btnAgregarRespuesta = tarjeta.querySelector(".main-container-questions-card-container-questions-button button");

    btnAgregarRespuesta.addEventListener("click", () => {
        agregarRespuesta(tarjeta);
    });

    contadorPreguntas++;

    // Feature 21: actualizar boton al agregar pregunta
    actualizarBotonCrear();
}

function validarCheckbox() {
    const tarjetas = document.querySelectorAll(".main-container-questions-card");

    for (let tarjeta of tarjetas) {
        const marcada = [...tarjeta.querySelectorAll(".check-question")]
            .some(check => check.checked);

        if (!marcada) {
            alert("Cada pregunta debe tener al menos una respuesta correcta.");
            return false;
        }
    }

    return true;
}

function validarInputs() {
    const inputs = document.querySelectorAll('input[type="text"]');

    for (let input of inputs) {
        if (input.value.trim() === "") {
            alert("Todos los campos deben estar llenos.");
            return false;
        }
    }

    return true;
}

function actualizarNumeracion() {
    const preguntas = document.querySelectorAll(".main-container-questions-card");

    preguntas.forEach((pregunta, index) => {
        pregunta.querySelector("h6").textContent = `Pregunta ${index + 1}`;
    });

    contadorPreguntas = preguntas.length + 1;
}

function configurarBotonesQuitar(tarjeta){
    tarjeta.querySelectorAll(".main-container-questions-card-options button").forEach(btn => {
        btn.addEventListener("click", () => {
            const respuestas = tarjeta.querySelectorAll(".main-container-questions-card-options");

            if (respuestas.length <= 1) {
                alert("La pregunta debe tener al menos una respuesta.");
                return;
            }

            btn.closest(".main-container-questions-card-options").remove();
        });
    });
}

function eliminarExamen(tarjeta, codigo){
    tarjeta.remove();

    examenesDB = examenesDB.filter(e => e.codigo != codigo);
    guardarExamen();

    document.querySelector(".users-top p").textContent = `${examenesDB.length} registros`;
}

function guardarExamen() {
    localStorage.setItem("examenes", JSON.stringify(examenesDB));
}

function editarExamen(examen){
    const btnActualizar = document.getElementById("crear");

    document.getElementById("codigo").value = examen.codigo;
    document.getElementById("titulo").value = examen.titulo;
    document.getElementById("tiempo").value = examen.tiempo;
    document.getElementById("porcentaje").value = examen.porcentaje;
    document.getElementById("descripcion").value = examen.descripcion;
    // Feature 7: cargar maxIntentos al editar
    document.getElementById("maxIntentos").value = examen.maxIntentos || 0;

    const contenedor = document.getElementById("contenedor-preguntas");
    contenedor.innerHTML = "";

    examen.preguntas.forEach((pregunta, index) => {
        const tarjeta = document.createElement("div");
        tarjeta.classList.add("main-container-questions-card");

        tarjeta.innerHTML = `
            <div class="main-container-questions-card-title">
                <h6>Pregunta ${index + 1}</h6>
                <button type="button" class="delete">Eliminar</button>
            </div>

            <div class="main-container-questions-card-text">
                <input type="text"
                    class="pregunta-text"
                    value="${pregunta.texto}">
            </div>

            <div class="main-container-questions-card-container-questions">
                <section></section>
            </div>
        `;

        const section = tarjeta.querySelector("section");

        pregunta.respuestas.forEach(respuesta => {
            const opcion = document.createElement("div");
            opcion.classList.add("main-container-questions-card-options");

            opcion.innerHTML = `
                <input type="radio"
                       name="pregunta-${index}"
                       class="check-question"
                       ${respuesta.correcta ? "checked" : ""}>

                <input type="text"
                       class="check-text"
                       value="${respuesta.texto}">

                <button type="button" class="gray">Quitar</button>
            `;

            section.append(opcion);
        });

        contenedor.append(tarjeta);
        const botonEliminar = tarjeta.querySelector(".main-container-questions-card-title button");

        botonEliminar.addEventListener("click", () => {
            tarjeta.remove();
            actualizarNumeracion();
            actualizarBotonCrear();
        });

        codigoEditando = examen.codigo;

        btnActualizar.textContent = "Actualizar";
        btnActualizar.setAttribute("onclick", "actualizarExamen()");

        contadorPreguntas = examen.preguntas.length + 1;
    });

    actualizarBotonCrear();
}

function agregarRespuesta(tarjeta) {
    const section = tarjeta.querySelector(".main-container-questions-card-container-questions section");

    const contenedorRespuesta = document.createElement("div");
    contenedorRespuesta.classList.add("main-container-questions-card-options");

    const nombreGrupo = tarjeta.querySelector(".check-question").name;

    contenedorRespuesta.innerHTML = `
    <input type="radio" name="${nombreGrupo}" class="check-question">
    <input type="text" class="check-text" placeholder="Escribe la respuesta aqui">
    <button type="button">Quitar</button>`;

    section.insertBefore(
        contenedorRespuesta,
        section.querySelector(".main-container-questions-card-container-questions-button")
    );

    contenedorRespuesta.querySelector("button").addEventListener("click", () => {
        const respuestas = tarjeta.querySelectorAll(".main-container-questions-card-options");

        if (respuestas.length <= 1) {
            alert("La pregunta debe tener al menos una respuesta.");
            return;
        }

        contenedorRespuesta.remove();
    });
}

function actualizarExamen(){
    const preguntas = document.querySelectorAll(".main-container-questions-card");

    if (preguntas.length < 1) {
        alert("Debe agregar al menos una pregunta.");
        return;
    }

    if (!validarRespuestas()) {
        return;
    }

    let bancoPreguntas = [];

    preguntas.forEach(tarjeta => {
        const textoPregunta = tarjeta.querySelector(".pregunta-text").value;

        let respuestas = [];

        tarjeta.querySelectorAll(".main-container-questions-card-options").forEach(opcion => {
            respuestas.push({
                texto: opcion.querySelector(".check-text").value,
                correcta: opcion.querySelector(".check-question").checked
            });
        });

        bancoPreguntas.push({
            texto: textoPregunta,
            respuestas: respuestas
        });
    });

    const nuevoCodigo = document.getElementById("codigo").value;

    const existe = examenesDB.some(
        e => e.codigo === nuevoCodigo && e.codigo !== codigoEditando
    );

    if (existe) {
        alert("Ya existe un examen con ese codigo");
        return;
    }

    const indice = examenesDB.findIndex(e => e.codigo == codigoEditando);

    examenesDB[indice] = {
        codigo: document.getElementById("codigo").value,
        titulo: document.getElementById("titulo").value,
        tiempo: document.getElementById("tiempo").value,
        porcentaje: document.getElementById("porcentaje").value,
        descripcion: document.getElementById("descripcion").value,
        preguntas: bancoPreguntas,
        // Feature 7: actualizar maxIntentos
        maxIntentos: Number(document.getElementById("maxIntentos").value) || 0
    };

    guardarExamen();

    document.getElementById("examenes").innerHTML = "";
    renderizarPaginaExamenes();

    limpiarFormulario();

    const btnActualizar = document.getElementById("crear");
    btnActualizar.textContent = "Crear";
    btnActualizar.setAttribute("onclick", "crearExamen()");

    codigoEditando = null;
}

function validarRespuestas() {
    const tarjetas = document.querySelectorAll(".main-container-questions-card");

    for (let tarjeta of tarjetas) {
        const respuestas = tarjeta.querySelectorAll(".main-container-questions-card-options");

        if (respuestas.length < 2) {
            alert("Cada pregunta debe tener al menos dos respuestas.");
            return false;
        }
    }

    return true;
}

// Feature 11: paginacion de examenes
function renderizarPaginaExamenes() {
    var contenedor = document.getElementById("examenes");
    contenedor.innerHTML = "";
    var inicio = (paginaExamen - 1) * POR_PAGINA_EXAMEN;
    var fin = inicio + POR_PAGINA_EXAMEN;
    var pagina = examenesDB.slice(inicio, fin);
    for (var i = 0; i < pagina.length; i++) {
        mostrarTarjeta(pagina[i]);
    }
    var infoEl = document.getElementById("pagina-info-examenes");
    if (infoEl) {
        var total = Math.ceil(examenesDB.length / POR_PAGINA_EXAMEN) || 1;
        infoEl.textContent = "Página " + paginaExamen + " de " + total;
    }
    document.querySelector(".users-top p").textContent = `${examenesDB.length} registros`;
}

function paginaAnteriorExamenes() {
    if (paginaExamen > 1) {
        paginaExamen--;
        renderizarPaginaExamenes();
    }
}

function paginaSiguienteExamenes() {
    var totalPaginas = Math.ceil(examenesDB.length / POR_PAGINA_EXAMEN);
    if (paginaExamen < totalPaginas) {
        paginaExamen++;
        renderizarPaginaExamenes();
    }
}

// Feature 15: ordenar examenes por campo
function ordenarExamenesPor(campo) {
    examenesDB.sort(function(a, b) {
        if (a[campo] < b[campo]) return -1;
        if (a[campo] > b[campo]) return 1;
        return 0;
    });
    document.getElementById("examenes").innerHTML = "";
    for (var i = 0; i < examenesDB.length; i++) {
        mostrarTarjeta(examenesDB[i]);
    }
}

// Feature 21: deshabilitar boton crear si no hay preguntas
function actualizarBotonCrear() {
    var preguntas = document.querySelectorAll(".main-container-questions-card");
    var boton = document.getElementById("crear");
    if (!boton) return;
    if (preguntas.length === 0) {
        boton.disabled = true;
        boton.style.opacity = "0.5";
        boton.style.cursor = "not-allowed";
    } else {
        boton.disabled = false;
        boton.style.opacity = "1";
        boton.style.cursor = "pointer";
    }
}

// llamar al cargar para que empiece deshabilitado si no hay preguntas
actualizarBotonCrear();

// ── Filtros en la lista de examenes del admin ──

function filtrarExamenesAdmin() {
    var texto = document.getElementById("buscar-examen-admin").value.toLowerCase();
    var filtroPct = document.getElementById("filtro-porcentaje-examen").value;
    var orden = document.getElementById("filtro-orden-examen").value;

    var lista = [];

    for (var i = 0; i < examenesDB.length; i++) {
        var e = examenesDB[i];
        var pasaTexto = true;
        var pasaPct = true;
        var pct = Number(e.porcentaje);

        // filtro por texto
        if (texto) {
            var enTitulo = e.titulo.toLowerCase().includes(texto);
            var enCodigo = e.codigo.toLowerCase().includes(texto);
            if (!enTitulo && !enCodigo) {
                pasaTexto = false;
            }
        }

        // filtro por rango de porcentaje
        if (filtroPct === "bajo" && pct > 60) pasaPct = false;
        if (filtroPct === "medio" && (pct < 61 || pct > 79)) pasaPct = false;
        if (filtroPct === "alto" && pct < 80) pasaPct = false;

        if (pasaTexto && pasaPct) {
            lista.push(e);
        }
    }

    // ordenar
    lista.sort(function(a, b) {
        if (orden === "titulo") {
            if (a.titulo < b.titulo) return -1;
            if (a.titulo > b.titulo) return 1;
            return 0;
        }
        if (orden === "porcentaje-asc") return Number(a.porcentaje) - Number(b.porcentaje);
        if (orden === "porcentaje-desc") return Number(b.porcentaje) - Number(a.porcentaje);
        if (orden === "tiempo-asc") return Number(a.tiempo) - Number(b.tiempo);
        if (orden === "tiempo-desc") return Number(b.tiempo) - Number(a.tiempo);
        return 0;
    });

    // mostrar resultados
    var contenedor = document.getElementById("examenes");
    contenedor.innerHTML = "";
    for (var j = 0; j < lista.length; j++) {
        mostrarTarjeta(lista[j]);
    }

    // actualizar contador
    var contadorEl = document.getElementById("contador-examenes-admin");
    if (contadorEl) {
        contadorEl.textContent = "Mostrando " + lista.length + " de " + examenesDB.length + " exámenes";
    }
}
