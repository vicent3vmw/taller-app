document.addEventListener('DOMContentLoaded', () => {
    // Verificar autenticación
    fetch('/api/auth/me')
        .then(res => {
            if (!res.ok) {
                window.location.href = '/login.html';
            }
            return res.json();
        })
        .then(data => {
            if (data.user) {
                const userNameDisplay = document.getElementById('userNameDisplay');
                if (userNameDisplay) {
                    userNameDisplay.textContent = data.user.workshop_name || data.user.username;
                }
            }
        })
        .catch(() => window.location.href = '/login.html');

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            fetch('/api/auth/logout', { method: 'POST' })
                .then(() => window.location.href = '/login.html');
        });
    }

    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const fichasGrid = document.getElementById('fichasGrid');
    const searchEmptyState = document.getElementById('searchEmptyState');
    const fichaModal = document.getElementById('fichaModal');
    const closeFichaBtn = document.querySelector('.close-ficha');

    let allMotos = [];

    // Cargar todas las motos al iniciar
    fetchMotos();

    async function fetchMotos() {
        try {
            const response = await fetch('/api/motos');
            if (!response.ok) throw new Error('Error al cargar motos');
            const result = await response.json();
            allMotos = result.data;
            renderFichasList(allMotos);
        } catch (error) {
            console.error('Error:', error);
            fichasGrid.innerHTML = '<p style="color: var(--danger-color)">Error al cargar los datos.</p>';
        }
    }

    function performSearch() {
        const query = searchInput.value.toLowerCase().trim();

        if (!query) {
            renderFichasList(allMotos);
            return;
        }

        // Dividir la búsqueda en palabras
        const searchTerms = query.split(/\s+/);

        const filteredMotos = allMotos.filter(moto => {
            // Combinar todos los campos en un solo texto para buscar
            const combinedText = `${moto.patente} ${moto.marca} ${moto.modelo} ${moto.cliente}`.toLowerCase();

            // Verificar que todas las palabras de búsqueda estén presentes
            return searchTerms.every(term => combinedText.includes(term));
        });

        renderFichasList(filteredMotos);
    }

    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') performSearch();
    });

    function renderFichasList(motos) {
        fichasGrid.innerHTML = '';

        if (motos.length === 0) {
            searchEmptyState.classList.remove('hidden');
            searchEmptyState.innerHTML = '<p>No se encontraron resultados.</p>';
            return;
        }

        searchEmptyState.classList.add('hidden');

        motos.forEach(moto => {
            const card = document.createElement('div');
            const estadoClass = moto.estado === 'Entregado' ? 'entregado' : 'pendiente';
            card.className = `ficha-card ${estadoClass}`;

            // Contenido de la tarjeta
            card.innerHTML = `
                <div class="status-indicator"></div>
                <div style="padding: 1rem; cursor: pointer;" onclick="abrirFicha(${moto.id})">
                    <div class="patente">${moto.patente}</div>
                    <div class="modelo">${moto.marca} ${moto.modelo}</div>
                    <div class="cliente" style="font-size: 0.9rem; color: var(--text-secondary); margin-top: 0.5rem;">${moto.cliente}</div>
                    <div class="status-text" style="margin-top: 0.5rem; display: inline-block;">${moto.estado}</div>
                </div>
                <div style="padding: 0.5rem 1rem; border-top: 1px solid var(--border-color); display: flex; justify-content: flex-end;">
                    <button onclick="eliminarFicha(${moto.id}, event)" class="btn-secondary btn-sm" style="color: var(--danger-color); border-color: var(--danger-color);">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        Eliminar
                    </button>
                </div>
            `;

            fichasGrid.appendChild(card);
        });
    }

    // Función helper para formatear fecha y hora sin puntos en am/pm
    function formatearFechaHora(fecha) {
        const d = new Date(fecha);
        const dia = String(d.getDate()).padStart(2, '0');
        const mes = String(d.getMonth() + 1).padStart(2, '0');
        const anio = String(d.getFullYear()).slice(-2);

        let horas = d.getHours();
        const minutos = String(d.getMinutes()).padStart(2, '0');
        const ampm = horas >= 12 ? 'pm' : 'am';
        horas = horas % 12;
        horas = horas ? horas : 12; // La hora '0' debe ser '12'
        const horasStr = String(horas).padStart(2, '0');

        return `${dia}-${mes}-${anio}<br>${horasStr}:${minutos} ${ampm}`;
    }

    // Función global para abrir ficha
    window.abrirFicha = async (id) => {
        try {
            const response = await fetch(`/api/motos/${id}`);
            if (!response.ok) throw new Error('Error al obtener datos');
            const result = await response.json();
            const moto = result.data;

            // Formatear fechas en formato compacto
            const fechaIngreso = formatearFechaHora(moto.fecha_ingreso);

            let fechaEntrega = 'Pendiente';
            if (moto.fecha_entrega) {
                fechaEntrega = formatearFechaHora(moto.fecha_entrega);
            }

            const fichaContent = document.getElementById('fichaContent');
            fichaContent.innerHTML = `
                <div class="ficha-header">
                    <h2>Ficha de Trabajo - Taller de Motos</h2>
                    <div class="ficha-id">Orden N° ${moto.id}</div>
                </div>

                <div class="ficha-section">
                    <h3>Información del Vehículo</h3>
                    <div class="ficha-grid">
                        <div class="ficha-field"><span class="field-label">Patente:</span><span class="field-value">${moto.patente}</span></div>
                        <div class="ficha-field"><span class="field-label">Marca:</span><span class="field-value">${moto.marca}</span></div>
                        <div class="ficha-field"><span class="field-label">Modelo:</span><span class="field-value">${moto.modelo}</span></div>
                    </div>
                </div>

                <div class="ficha-section">
                    <h3>Información del Cliente</h3>
                    <div class="ficha-grid">
                        <div class="ficha-field"><span class="field-label">Nombre:</span><span class="field-value">${moto.cliente}</span></div>
                        <div class="ficha-field"><span class="field-label">Email:</span><span class="field-value">${moto.client_email || 'No registrado'}</span></div>
                        <div class="ficha-field"><span class="field-label">Teléfono:</span><span class="field-value">${moto.telefono}</span></div>
                    </div>
                </div>

                <div class="ficha-section">
                    <h3>Fechas y Estado</h3>
                    <div class="ficha-grid">
                        <div class="ficha-field"><span class="field-label">Ingreso:</span><span class="field-value">${fechaIngreso}</span></div>
                        <div class="ficha-field"><span class="field-label">Entrega:</span><span class="field-value">${fechaEntrega}</span></div>
                        <div class="ficha-field"><span class="field-label">Estado:</span><span class="field-value">${moto.estado}</span></div>
                    </div>
                </div>

                <div class="ficha-section">
                    <h3>Descripción de la Falla</h3>
                    <div class="ficha-text-content">${moto.descripcion_falla || 'No especificada'}</div>
                </div>

                ${moto.trabajo_realizado ? `
                <div class="ficha-section">
                    <h3>Trabajo Realizado</h3>
                    <div class="ficha-text-content">${moto.trabajo_realizado}</div>
                </div>` : ''}

                <div class="ficha-footer">
                    <div class="signature-section">
                        <div class="signature-line"><div class="signature-label">Firma del Técnico</div><div class="signature-box"></div></div>
                        <div class="signature-line"><div class="signature-label">Firma del Cliente</div><div class="signature-box"></div></div>
                    </div>
                </div>
            `;

            fichaModal.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            alert('Error al cargar la ficha');
        }
    };

    // Función global para eliminar ficha
    window.eliminarFicha = async (id, event) => {
        event.stopPropagation(); // Evitar abrir la ficha al hacer click en eliminar

        if (!confirm('¿Estás seguro de que deseas eliminar esta ficha? Esta acción no se puede deshacer.')) {
            return;
        }

        try {
            const response = await fetch(`/api/motos/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Error al eliminar');

            alert('Ficha eliminada correctamente');
            fetchMotos(); // Recargar lista
        } catch (error) {
            console.error(error);
            alert('Error al eliminar la ficha');
        }
    };

    closeFichaBtn.addEventListener('click', () => {
        fichaModal.classList.add('hidden');
    });
});
