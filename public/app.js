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
        .catch(err => {
            console.error('Auth check failed:', err);
            // Only redirect if it's an auth error (401/403) or network error preventing auth check
            // But since we can't easily distinguish network error from logic error in catch,
            // we should rely on the first .then checking res.ok.
            // If we are here, it might be a JSON parse error or logic error.
            // Safest is to NOT redirect blindly if we might be logged in.
            // However, if fetch failed entirely, we probably want to redirect.
            // Let's check if we actually have a user session from the previous step if possible?
            // Actually, the first .then handles the redirect for !res.ok.
            // So this catch is for network errors or JSON errors.
            // If it's a DOM error (like userNameDisplay missing), we DO NOT want to redirect.
            // So we should move the DOM manipulation into a try/catch or ensure it doesn't throw.
            // I've added the check for userNameDisplay above.
            // Now I'll remove the blind redirect in catch, or make it conditional.
            // If the error is "TypeError", it's likely code error.
            if (err.name !== 'TypeError') {
                window.location.href = '/login.html';
            }
        });

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            fetch('/api/auth/logout', { method: 'POST' })
                .then(() => window.location.href = '/login.html');
        });
    }

    const registroForm = document.getElementById('registroForm');
    const motosList = document.getElementById('motosList');
    const emptyState = document.getElementById('emptyState');

    const entregaModal = document.getElementById('entregaModal');
    const entregaForm = document.getElementById('entregaForm');
    const motoIdEntrega = document.getElementById('motoIdEntrega');
    const closeBtns = document.querySelectorAll('.close-modal, .close-modal-btn');

    // Variable global para almacenar todas las motos
    let allMotos = [];

    // Manejar envío del formulario de registro
    if (registroForm) {
        registroForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = new FormData(registroForm);
            const data = Object.fromEntries(formData.entries());

            try {
                const response = await fetch('/api/motos', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                if (!response.ok) {
                    throw new Error('Error al registrar la moto');
                }

                // Limpiar formulario y recargar lista
                registroForm.reset();
                fetchMotos();
                alert('Moto registrada exitosamente');

            } catch (error) {
                console.error('Error:', error);
                alert('Hubo un error al registrar la moto.');
            }
        });
    }

    // Manejar envío del formulario de entrega
    if (entregaForm) {
        entregaForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = motoIdEntrega.value;
            const trabajo = document.getElementById('trabajo_realizado').value;

            try {
                const response = await fetch(`/api/motos/${id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        estado: 'Entregado',
                        trabajo_realizado: trabajo
                    })
                });

                if (!response.ok) {
                    throw new Error('Error al actualizar la moto');
                }

                closeModal();
                fetchMotos();
                alert('Moto marcada como entregada');

            } catch (error) {
                console.error('Error:', error);
                alert('Hubo un error al actualizar el estado.');
            }
        });
    }

    // Cerrar modal
    closeBtns.forEach(btn => {
        btn.addEventListener('click', closeModal);
    });

    function closeModal() {
        if (entregaModal) entregaModal.classList.add('hidden');
        if (entregaForm) entregaForm.reset();
    }

    // Función helper para formatear hora sin puntos en am/pm
    function formatearHora(fecha) {
        const d = new Date(fecha);
        let horas = d.getHours();
        const minutos = String(d.getMinutes()).padStart(2, '0');
        const ampm = horas >= 12 ? 'pm' : 'am';
        horas = horas % 12;
        horas = horas ? horas : 12;
        const horasStr = String(horas).padStart(2, '0');
        return `${horasStr}:${minutos} ${ampm}`;
    }

    // Exponer función para abrir modal (necesario porque se llama desde HTML generado)
    window.abrirModalEntrega = (id) => {
        motoIdEntrega.value = id;
        entregaModal.classList.remove('hidden');
    };

    // Función para abrir ficha de trabajo
    window.abrirFicha = async (id) => {
        try {
            const response = await fetch(`/api/motos/${id}`);
            if (!response.ok) {
                throw new Error('Error al obtener los datos de la moto');
            }

            const result = await response.json();
            const moto = result.data;

            // Formatear fechas
            const fechaIngreso = new Date(moto.fecha_ingreso).toLocaleString('es-CL', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            let fechaEntrega = 'Pendiente';
            if (moto.fecha_entrega) {
                fechaEntrega = new Date(moto.fecha_entrega).toLocaleString('es-CL', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            }

            // Generar contenido de la ficha
            const fichaContent = document.getElementById('fichaContent');
            fichaContent.innerHTML = `
                <div class="ficha-header">
                    <h2>Ficha de Trabajo - Taller de Motos</h2>
                    <div class="ficha-id">Orden N° ${moto.id}</div>
                </div>

                <div class="ficha-section">
                    <h3>Información del Vehículo</h3>
                    <div class="ficha-grid">
                        <div class="ficha-field">
                            <span class="field-label">Patente:</span>
                            <span class="field-value">${moto.patente}</span>
                        </div>
                        <div class="ficha-field">
                            <span class="field-label">Marca:</span>
                            <span class="field-value">${moto.marca}</span>
                        </div>
                        <div class="ficha-field">
                            <span class="field-label">Modelo:</span>
                            <span class="field-value">${moto.modelo}</span>
                        </div>
                    </div>
                </div>

                <div class="ficha-section">
                    <h3>Información del Cliente</h3>
                    <div class="ficha-grid">
                        <div class="ficha-field">
                            <span class="field-label">Nombre:</span>
                            <span class="field-value">${moto.cliente}</span>
                        </div>
                        <div class="ficha-field">
                            <span class="field-label">Email:</span>
                            <span class="field-value">${moto.client_email || 'No registrado'}</span>
                        </div>
                        <div class="ficha-field">
                            <span class="field-label">Teléfono:</span>
                            <span class="field-value">${moto.telefono}</span>
                        </div>
                    </div>
                </div>

                <div class="ficha-section">
                    <h3>Fechas</h3>
                    <div class="ficha-grid">
                        <div class="ficha-field">
                            <span class="field-label">Fecha de Ingreso:</span>
                            <span class="field-value">${fechaIngreso}</span>
                        </div>
                        <div class="ficha-field">
                            <span class="field-label">Fecha de Entrega:</span>
                            <span class="field-value ${moto.fecha_entrega ? 'delivered' : 'pending'}">${fechaEntrega}</span>
                        </div>
                        <div class="ficha-field">
                            <span class="field-label">Estado:</span>
                            <span class="field-value">
                                <span class="status-badge ${moto.estado === 'Entregado' ? 'entregado' : 'pendiente'}">${moto.estado}</span>
                            </span>
                        </div>
                    </div>
                </div>

                <div class="ficha-section">
                    <h3>Descripción de la Falla</h3>
                    <div class="ficha-text-content">
                        ${moto.descripcion_falla || 'No especificada'}
                    </div>
                </div>

                ${moto.trabajo_realizado ? `
                <div class="ficha-section">
                    <h3>Trabajo Realizado</h3>
                    <div class="ficha-text-content">
                        ${moto.trabajo_realizado}
                    </div>
                </div>
                ` : ''}

                <div class="ficha-footer">
                    <div class="signature-section">
                        <div class="signature-line">
                            <div class="signature-label">Firma del Técnico</div>
                            <div class="signature-box"></div>
                        </div>
                        <div class="signature-line">
                            <div class="signature-label">Firma del Cliente</div>
                            <div class="signature-box"></div>
                        </div>
                    </div>
                </div>
            `;

            // Mostrar modal
            document.getElementById('fichaModal').classList.remove('hidden');

        } catch (error) {
            console.error('Error:', error);
            alert('Hubo un error al cargar la ficha de trabajo.');
        }
    };

    // Cerrar modal de ficha
    const closeFichaBtn = document.querySelector('.close-ficha');
    if (closeFichaBtn) {
        closeFichaBtn.addEventListener('click', () => {
            document.getElementById('fichaModal').classList.add('hidden');
        });
    }

    // Función para obtener y mostrar las motos
    async function fetchMotos() {
        if (!motosList) return; // Si no estamos en la página principal

        try {
            const response = await fetch('/api/motos');
            if (!response.ok) {
                throw new Error('Error al obtener las motos');
            }

            const result = await response.json();
            const motos = result.data;
            allMotos = motos; // Actualizar lista para búsqueda

            renderMotos(motos);

        } catch (error) {
            console.error('Error:', error);
            motosList.innerHTML = '<tr><td colspan="8" style="text-align:center; color: var(--danger-color);">Error al cargar los datos</td></tr>';
        }
    }

    // Función para renderizar la tabla
    function renderMotos(motos) {
        motosList.innerHTML = '';

        if (motos.length === 0) {
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');

        motos.forEach(moto => {
            const row = document.createElement('tr');

            // Formatear fechas en formato compacto
            const fechaIngresoObj = new Date(moto.fecha_ingreso);
            const fechaIngresoStr = fechaIngresoObj.toLocaleDateString('es-CL', {
                day: '2-digit', month: '2-digit', year: '2-digit'
            });
            const horaIngresoStr = formatearHora(moto.fecha_ingreso);

            let fechasHtml = `<div style="font-size: 0.8em; line-height: 1.3;"><strong>Entrada</strong><br>${fechaIngresoStr}<br>${horaIngresoStr}</div>`;

            if (moto.fecha_entrega) {
                const fechaEntregaObj = new Date(moto.fecha_entrega);
                const fechaEntregaStr = fechaEntregaObj.toLocaleDateString('es-CL', {
                    day: '2-digit', month: '2-digit', year: '2-digit'
                });
                const horaEntregaStr = formatearHora(moto.fecha_entrega);
                fechasHtml += `<div style="font-size: 0.8em; margin-top: 6px; line-height: 1.3;"><strong style="color: var(--success-color)">Salida</strong><br>${fechaEntregaStr}<br>${horaEntregaStr}</div>`;
            }

            const isEntregado = moto.estado === 'Entregado';
            const estadoClass = isEntregado ? 'entregado' : 'pendiente';

            // Mostrar falla y trabajo realizado si existe
            let detalles = `<strong>Falla:</strong> ${moto.descripcion_falla}`;
            if (moto.trabajo_realizado) {
                detalles += `<br><br><strong style="color: var(--success-color)">Realizado:</strong> ${moto.trabajo_realizado}`;
            }

            row.innerHTML = `
                <td>${fechasHtml}</td>
                <td style="font-weight: 600;">${moto.patente}</td>
                <td>
                    <div style="font-weight: 600">${moto.marca}</div>
                    <div style="font-size: 0.9em; color: var(--text-secondary)">${moto.modelo}</div>
                </td>
                <td>
                    <div style="font-weight: 600">${moto.cliente}</div>
                    <div style="font-size: 0.9em; color: var(--text-secondary)">${moto.telefono}</div>
                    ${moto.client_email ? `<div style="font-size: 0.8em; color: var(--primary-color)">${moto.client_email}</div>` : ''}
                </td>
                <td style="font-size: 0.9em; max-width: 250px;">${detalles}</td>
                <td>
                    <span class="status-badge ${estadoClass} ${!isEntregado ? 'pulse' : ''}">
                        ${moto.estado}
                    </span>
                </td>
                <td>
                    ${!isEntregado ? `
                        <button onclick="abrirModalEntrega(${moto.id})" class="btn-primary btn-sm" style="width: 100%">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            Finalizar
                        </button>
                    ` : '<span style="color: var(--success-color); font-size: 0.9em;">Completado</span>'}
                </td>
                <td>
                    <button onclick="abrirFicha(${moto.id})" class="btn-secondary btn-sm" title="Ver Ficha">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            <path d="M14 2v6h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            <path d="M16 13H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            <path d="M16 17H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            <path d="M10 9H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        Ver Ficha
                    </button>
                </td>
            `;

            motosList.appendChild(row);
        });
    }

    // Cargar motos al iniciar
    if (motosList) fetchMotos();
});
