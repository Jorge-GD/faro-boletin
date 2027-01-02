// La lista de «Modelos»: ver solo los de una herramienta y ordenar por cualquier columna. Sin este guion la lista se lee entera.
(() => {
  "use strict";
  const tabla = document.getElementById("todos-los-modelos");
  if (!tabla) return;
  const cuerpo = tabla.tBodies[0];
  const filas = [...cuerpo.rows];

  // --- ver solo los de una herramienta ---
  const elegir = document.getElementById("elegir-herramienta");
  elegir.hidden = false;
  elegir.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-ver]");
    if (!boton) return;
    for (const b of elegir.querySelectorAll("[data-ver]")) b.setAttribute("aria-pressed", String(b === boton));
    const ver = boton.dataset.ver;
    for (const f of filas) f.hidden = ver !== "" && !f.dataset.donde.split(" ").includes(ver);
  });

  // --- ordenar: las cifras, de más a menos la primera vez; los nombres, de la A a la Z; lo que no tiene cifra, siempre al final ---
  const alfabeto = new Intl.Collator("es", { numeric: true });
  const valor = (fila, i) => (fila.cells[i].dataset.valor === undefined ? null : Number(fila.cells[i].dataset.valor));
  const cabeceras = [...tabla.tHead.rows[0].cells].slice(0, -1);
  const comparar = (i, baja) => (a, b) => {
    if (i === 0) return alfabeto.compare(a.cells[0].textContent, b.cells[0].textContent) * (baja ? -1 : 1);
    const [x, y] = [valor(a, i), valor(b, i)];
    if (x === null || y === null) return (x === null) - (y === null);
    return baja ? y - x : x - y;
  };
  cabeceras.forEach((celda, i) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "ordenar";
    boton.append(celda.firstChild);
    celda.prepend(boton);
    boton.addEventListener("click", () => {
      const baja = celda.hasAttribute("aria-sort") ? celda.getAttribute("aria-sort") === "ascending" : i !== 0;
      for (const c of cabeceras) c.removeAttribute("aria-sort");
      celda.setAttribute("aria-sort", baja ? "descending" : "ascending");
      cuerpo.append(...filas.sort(comparar(i, baja)));
    });
  });
})();
