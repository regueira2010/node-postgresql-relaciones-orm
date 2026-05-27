const API_URL = '/api/paises';

let offsetActual = 0;
let limitActual = 10;

function mostrarMensaje(mensaje, tipo) {
    const msg = document.getElementById('mensaje');
    msg.textContent = mensaje;
    msg.className = `alert alert-${tipo}`;
    msg.classList.remove('d-none');
    setTimeout(() => msg.classList.add('d-none'), 3000);
}

async function cargarPaises(offset = 0) {
    const limit = document.getElementById('limit').value;
    limitActual = parseInt(limit);
    offsetActual = offset;
    
    const loading = document.getElementById('loading');
    const tbody = document.getElementById('tabla-paises');
    const infoPag = document.getElementById('info-paginacion');
    
    loading.classList.remove('d-none');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center">Cargando...</td></tr>';
    
    try {
        const res = await fetch(`${API_URL}?limit=${limitActual}&offset=${offsetActual}`);
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.mensaje);
        
        if (data.data && data.data.length > 0) {
            tbody.innerHTML = data.data.map(p => `
                <tr>
                    <td>${p.nombre}</td>
                    <td>${p.continente}</td>
                    <td>${p.poblacion.toLocaleString()}</td>
                    <td>${p.pib_2019.toLocaleString()}</td>
                    <td>${p.pib_2020.toLocaleString()}</td>
                </tr>
            `).join('');
            
            if (data.hasMore) {
                infoPag.innerHTML = `Mostrando registros ${offsetActual + 1} a ${offsetActual + data.data.length}. Hay más.`;
                document.getElementById('btn-siguiente').disabled = false;
            } else {
                infoPag.innerHTML = `Mostrando ${data.data.length} registros. Fin de la lista.`;
                document.getElementById('btn-siguiente').disabled = true;
            }
        } else {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center">No hay países</td></tr>';
            document.getElementById('btn-siguiente').disabled = true;
        }
        
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-danger">Error: ${error.message}</td></tr>`;
    } finally {
        loading.classList.add('d-none');
    }
}

document.getElementById('form-agregar').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const datos = {
        nombre: document.getElementById('nombre').value.trim(),
        continente: document.getElementById('continente').value.trim(),
        poblacion: parseInt(document.getElementById('poblacion').value),
        pib_2019: parseInt(document.getElementById('pib_2019').value),
        pib_2020: parseInt(document.getElementById('pib_2020').value)
    };
    
    try {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });
        
        const data = await res.json();
        
        if (res.ok) {
            mostrarMensaje(data.mensaje, 'success');
            document.getElementById('form-agregar').reset();
            cargarPaises(0);
        } else {
            mostrarMensaje(data.mensaje, 'danger');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión', 'danger');
    }
});

document.getElementById('form-eliminar').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const nombre = document.getElementById('nombre-eliminar').value.trim();
    
    if (!nombre) {
        mostrarMensaje('Ingrese un nombre', 'warning');
        return;
    }
    
    if (!confirm(`¿Eliminar "${nombre}"?`)) return;
    
    try {
        const res = await fetch(`${API_URL}/${encodeURIComponent(nombre)}`, { method: 'DELETE' });
        const data = await res.json();
        
        if (res.ok) {
            mostrarMensaje(data.mensaje, 'success');
            document.getElementById('form-eliminar').reset();
            cargarPaises(0);
        } else {
            mostrarMensaje(data.mensaje, 'danger');
        }
    } catch (error) {
        mostrarMensaje('Error de conexión', 'danger');
    }
});

document.getElementById('btn-cargar').addEventListener('click', () => cargarPaises(0));
document.getElementById('btn-siguiente').addEventListener('click', () => cargarPaises(offsetActual + limitActual));

cargarPaises(0);