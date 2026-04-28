let meds = JSON.parse(localStorage.getItem('meds')) || [];
let largeFont = JSON.parse(localStorage.getItem('largeFont')) || false;
let tourVisto = JSON.parse(localStorage.getItem('tourVisto')) || false;
let currentFilter = 'all'; // 'all' o 'pending'

const tips = [
    "Beber agua es esencial para la absorción de los medicamentos.",
    "Nunca tomes medicamentos recetados para otra persona.",
    "Intenta tomar tus medicinas a la misma hora todos los días para crear un hábito.",
    "Consulta a tu médico antes de mezclar medicamentos con suplementos naturales.",
    "Conserva tus medicinas en un lugar fresco y seco, lejos de la luz directa.",
    "Si olvidas una dosis, no tomes el doble en la siguiente. Consulta a tu médico."
];

// Configuración inicial de la aplicación
function init() {
    if (largeFont) {
        document.body.classList.add('large-text');
    }
    
    const tipIndex = Math.floor(Math.random() * tips.length);
    document.getElementById('consejo-texto').innerText = tips[tipIndex];

    render();
    
    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
    
    setInterval(checkNotificaciones, 60000);

    // Iniciar tour automáticamente si es la primera vez
    if (!tourVisto) {
        setTimeout(iniciarTour, 800);
    }
}

function toggleLargeFont() {
    largeFont = !largeFont;
    localStorage.setItem('largeFont', JSON.stringify(largeFont));
    document.body.classList.toggle('large-text', largeFont);
}

function guardar() {
    localStorage.setItem('meds', JSON.stringify(meds));
}

function setFilter(filter) {
    currentFilter = filter;
    document.getElementById('filter-all').classList.toggle('active', filter === 'all');
    document.getElementById('filter-pending').classList.toggle('active', filter === 'pending');
    render();
}

function obtenerIconoPorTipo(tipo) {
    switch(tipo) {
        case 'jarabe': return 'beaker';
        case 'inyeccion': return 'syringe';
        case 'gotas': return 'droplet';
        case 'inhalador': return 'wind';
        case 'pastilla':
        default: return 'pill';
    }
}

function obtenerFechaActualString() {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
}

function obtenerDiaSemana() {
    return new Date().getDay(); // 0 es Domingo, 1 es Lunes...
}

function render() {
    const lista = document.getElementById('lista');
    lista.innerHTML = '';
    
    const fechaHoy = obtenerFechaActualString();
    const diaActual = obtenerDiaSemana();

    // Filtrar medicamentos
    let medsAMostrar = meds.filter(m => {
        // Verificar si aplica hoy
        const aplicaHoy = m.dias && m.dias.includes(diaActual);
        const yaTomado = m.ultimaToma === fechaHoy;
        
        if (currentFilter === 'pending') {
            return aplicaHoy && !yaTomado;
        }
        return true;
    });

    if (medsAMostrar.length === 0) {
        lista.innerHTML = `
            <div style="text-align: center; color: var(--text-muted); padding: 30px 20px;">
                <i data-lucide="smile" style="width: 48px; height: 48px; margin-bottom: 12px; opacity: 0.5;"></i>
                <p>${currentFilter === 'pending' ? '¡Todo al día! No hay tomas pendientes hoy.' : 'No tienes recordatorios configurados.'}</p>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
        return;
    }

    medsAMostrar.forEach((m) => {
        // Encontrar índice real en el array original para las acciones
        const indexReal = meds.findIndex(item => item.id === m.id);
        const yaTomado = m.ultimaToma === fechaHoy;
        
        const li = document.createElement('li');
        li.className = `med-item ${yaTomado ? 'taken' : ''}`;
        
        const iconoName = obtenerIconoPorTipo(m.tipo);
        
        li.innerHTML = `
            <div class="med-content">
                <div class="med-icon">
                    <i data-lucide="${yaTomado ? 'check-circle' : iconoName}"></i>
                </div>
                <div class="med-info">
                    <span class="med-name">${m.nombre}</span>
                    <span class="med-details">
                        ${m.dosis ? `<strong>${m.dosis}</strong>` : ''} 
                        ${m.instrucciones && m.instrucciones !== 'Ninguna' ? ` • ${m.instrucciones}` : ''}
                    </span>
                    <span class="med-time">
                        <i data-lucide="clock" style="width: 14px; height: 14px;"></i> ${m.hora}
                    </span>
                </div>
            </div>
            <div class="med-actions">
                ${!yaTomado ? `
                <button class="btn-action btn-check" onclick="marcarTomado(${indexReal})" title="Marcar como tomado">
                    <i data-lucide="check"></i>
                </button>
                ` : `
                <button class="btn-action btn-check" onclick="deshacerTomado(${indexReal})" title="Deshacer toma" style="background:#E5E7EB; color:var(--text-muted);">
                    <i data-lucide="rotate-ccw"></i>
                </button>
                `}
                <button class="btn-action btn-delete" onclick="eliminar(${indexReal})" title="Eliminar recordatorio">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
        lista.appendChild(li);
    });

    if (window.lucide) {
        lucide.createIcons();
    }
}

function updateDaysSummary() {
    const checkboxes = document.querySelectorAll('#dias-semana input[type="checkbox"]');
    const checked = Array.from(checkboxes).filter(cb => cb.checked);
    const summaryEl = document.getElementById('days-summary');
    
    if (checked.length === 7) {
        summaryEl.innerText = 'Todos los días';
        summaryEl.style.color = 'var(--primary)';
        summaryEl.style.background = '#EEF2FF';
    } else if (checked.length === 0) {
        summaryEl.innerText = 'Ningún día';
        summaryEl.style.color = 'var(--danger)';
        summaryEl.style.background = '#FEF2F2';
    } else if (checked.length === 5 && 
               !document.querySelector('input[value="6"]').checked && 
               !document.querySelector('input[value="0"]').checked) {
        summaryEl.innerText = 'Entre semana';
        summaryEl.style.color = 'var(--accent)';
        summaryEl.style.background = '#ECFDF5';
    } else if (checked.length === 2 && 
               document.querySelector('input[value="6"]').checked && 
               document.querySelector('input[value="0"]').checked) {
        summaryEl.innerText = 'Fines de semana';
        summaryEl.style.color = 'var(--accent)';
        summaryEl.style.background = '#ECFDF5';
    } else {
        const diaNombres = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        // Si son de 1 a 4 días, listarlos o mostrar resumen genérico
        if (checked.length <= 3) {
            const diasTexto = checked.map(cb => diaNombres[cb.value]).join(', ');
            summaryEl.innerText = diasTexto;
        } else {
            summaryEl.innerText = `${checked.length} días/sem`;
        }
        summaryEl.style.color = 'var(--text-main)';
        summaryEl.style.background = '#F3F4F6';
    }
}

function agregar() {
    const nombre = document.getElementById('nombre').value.trim();
    const hora = document.getElementById('hora').value;
    const tipo = document.getElementById('tipo').value;
    const dosis = document.getElementById('dosis').value.trim();
    const instrucciones = document.getElementById('instrucciones').value;
    
    // Obtener días seleccionados
    const checkboxes = document.querySelectorAll('#dias-semana input:checked');
    const dias = Array.from(checkboxes).map(cb => parseInt(cb.value));

    if (!nombre || !hora) {
        alert('Por favor, completa el nombre del medicamento y la hora.');
        return;
    }
    
    if (dias.length === 0) {
        alert('Selecciona al menos un día de la semana.');
        return;
    }

    const nuevoMed = {
        id: Date.now(), // ID único
        nombre,
        hora,
        tipo,
        dosis,
        instrucciones,
        dias,
        ultimaToma: null
    };

    meds.push(nuevoMed);
    meds.sort((a, b) => a.hora.localeCompare(b.hora));
    guardar();
    
    // Volver al tab "Todos" para que el usuario vea su nuevo med
    currentFilter = 'all';
    document.getElementById('filter-all').classList.add('active');
    document.getElementById('filter-pending').classList.remove('active');
    
    render();
    
    // Limpiar campos principales
    document.getElementById('nombre').value = '';
    document.getElementById('dosis').value = '';
    document.getElementById('hora').value = '';
    
    // Resetear visualización de días
    document.querySelectorAll('#dias-semana input').forEach(cb => cb.checked = true);
    updateDaysSummary();
    
    document.getElementById('nombre').focus();
}

function marcarTomado(index) {
    meds[index].ultimaToma = obtenerFechaActualString();
    guardar();
    render();
}

function deshacerTomado(index) {
    meds[index].ultimaToma = null;
    guardar();
    render();
}

function eliminar(index) {
    if(confirm('¿Seguro que deseas eliminar permanentemente este recordatorio?')) {
        meds.splice(index, 1);
        guardar();
        render();
    }
}

// SISTEMA DE NOTIFICACIONES
function checkNotificaciones() {
    const ahora = new Date();
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const horaActual = `${horas}:${minutos}`;
    
    const fechaHoy = obtenerFechaActualString();
    const diaActual = obtenerDiaSemana();

    meds.forEach(m => {
        // Solo notificar si:
        // 1. Coincide la hora
        // 2. Aplica para el día de hoy
        // 3. No ha sido marcado como tomado hoy
        if (m.hora === horaActual && m.dias && m.dias.includes(diaActual) && m.ultimaToma !== fechaHoy) {
            mostrarNotificacion(m);
        }
    });
}

function mostrarNotificacion(med) {
    const title = '¡Es hora de tu medicación!';
    let bodyText = `Recuerda tomar: ${med.nombre}`;
    if (med.dosis) bodyText += `\nDosis: ${med.dosis}`;
    if (med.instrucciones && med.instrucciones !== 'Ninguna') bodyText += `\nNota: ${med.instrucciones}`;
    
    const options = {
        body: bodyText,
        vibrate: [200, 100, 200, 100, 200, 100, 400],
        requireInteraction: true,
        tag: `med-${med.id}` // Evita notificaciones duplicadas para el mismo med
    };

    if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function(registration) {
            registration.showNotification(title, options);
        });
    } else if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, options);
    }
}

// INTEGRACIÓN DEL TOUR INTERACTIVO (Driver.js)
function iniciarTour() {
    const driver = window.driver.js.driver;
    const driverObj = driver({
        showProgress: true,
        nextBtnText: 'Siguiente',
        prevBtnText: 'Atrás',
        doneBtnText: '¡Entendido!',
        steps: [
            {
                element: '#card-add',
                popover: {
                    title: 'Añadir Medicamento',
                    description: 'Aquí puedes registrar tus medicamentos, dosis y la hora exacta en la que debes tomarlos.',
                    side: "bottom", align: 'start'
                }
            },
            {
                element: '#card-days',
                popover: {
                    title: 'Días Específicos',
                    description: 'Selecciona qué días de la semana necesitas tomar esta medicación. ¡Perfecto para tratamientos intermitentes!',
                    side: "top", align: 'start'
                }
            },
            {
                element: '#btn-save',
                popover: {
                    title: 'Guardar',
                    description: 'Haz clic aquí para activar el recordatorio y guardar tu configuración.',
                    side: "top", align: 'start'
                }
            },
            {
                element: '#card-filters',
                popover: {
                    title: 'Filtros Rápidos',
                    description: 'Alterna entre "Todos" tus medicamentos y los que tienes "Pendientes" para el día de hoy.',
                    side: "bottom", align: 'start'
                }
            },
            {
                element: '#card-list',
                popover: {
                    title: 'Lista y Seguimiento',
                    description: 'Aquí verás tus recordatorios. Presiona el botón verde con el ícono de check cuando te tomes la pastilla para que deje de sonar por hoy.',
                    side: "top", align: 'start'
                }
            },
            {
                element: '#toggle-font',
                popover: {
                    title: 'Accesibilidad',
                    description: 'Si necesitas ver las letras más grandes, presiona este botón en cualquier momento.',
                    side: "bottom", align: 'end'
                }
            }
        ],
        onDestroyStarted: () => {
            if (!tourVisto) {
                tourVisto = true;
                localStorage.setItem('tourVisto', JSON.stringify(true));
            }
            driverObj.destroy();
        }
    });
    
    driverObj.drive();
}

document.addEventListener('DOMContentLoaded', init);