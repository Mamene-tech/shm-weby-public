// --- KONFIGURACE ---
// 1. Zde vložte URL, kterou jste získali při "Nasazení" v Google Apps Script
const SCRIPT_URL = "###VLOZIT-ADRESU-GOOGLE-SKRIPTU###";

// 2. Zde vložte ID vašeho kalendáře (např. klub@shm.cz)
const GCAL_ID = "###VLOZIT-ID-VASEHO-KALENDARE###";


// Funkce pro barvy podle vašich 4 skupin
function getThemeColor(colorId) {
    // 1. Azurová (default), Levandulová (1), Borůvková (9)
    if (!colorId || colorId === "" || colorId === "1" || colorId === "9") {
        return "#298DC0";
    }
    // 2. Rajčatová (11), Mandarinková (6)
    if (colorId === "11" || colorId === "6") {
        return "#eb3621";
    }
    // 3. Šalvějová (2), Bazalková (10)
    if (colorId === "2" || colorId === "10") {
        return "#678b08";
    }
    // 4. Ostatní
    return "#37383B";
}

function initCalendar() {
    // Eventy pro spodní tlačítka
    document.getElementById('gcal-print-btn')?.addEventListener('click', () => window.print());
        document.getElementById('gcal-subscribe-btn')?.addEventListener('click', () => {
        window.open(`https://calendar.google.com/calendar/render?cid=${GCAL_ID}`, '_blank');
    });

    setupModal();

    // Načtení dat z Apps Script mostu
    fetch(SCRIPT_URL)
        .then(res => res.json())
        .then(data => {
            const container = document.getElementById('gcal-events');
            container.innerHTML = '';
            if (data && data.length > 0) renderEvents(data, container);
            else container.innerHTML = '<p>Žádné nadcházející události.</p>';
        })
        .catch(err => {
            console.error("Chyba:", err);
            document.getElementById('gcal-events').innerHTML = 'Chyba při načítání dat.';
        });
}

function renderEvents(events, container) {
    const grouped = {};
    events.forEach(e => {
        let groupDate = new Date(e.start);
        groupDate.setHours(0,0,0,0);
        const key = groupDate.toDateString();
        if (!grouped[key]) grouped[key] = { dateObj: groupDate, events: [] };
        grouped[key].events.push(e);
    });

    // Vytvoření bílého boxu
    const wrapper = document.createElement('div');
    wrapper.id = 'gcal-events-wrapper';
    container.appendChild(wrapper);

    Object.values(grouped).sort((a,b) => a.dateObj - b.dateObj).forEach(group => {
        const dayName = group.dateObj.toLocaleDateString('cs-CZ', { weekday: 'long' });
        let dateName = group.dateObj.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
        let finalDayName = dayName;

        // --- NOVÁ LOGIKA PRO ROZSAH V HLAVIČCE ---
        // Podíváme se na první akci dne. Pokud je vícedenní, upravíme nadpis.
        const firstEvt = group.events[0];
        const dStart = new Date(firstEvt.start);
        const dEnd = new Date(new Date(firstEvt.end).getTime() - 1); // Ošetření konce (půlnoc)

        if (dStart.getDate() !== dEnd.getDate()) {
            // Formát data: 13.7. – 17.7. 2026
            dateName = `${dStart.getDate()}.${dStart.getMonth() + 1}. – ${dEnd.getDate()}.${dEnd.getMonth() + 1}. ${dStart.getFullYear()}`;
            // Formát dne: pondělí – pátek
            const dayEndName = dEnd.toLocaleDateString('cs-CZ', { weekday: 'long' });
            finalDayName = `${dayName} – ${dayEndName}`;
        }

        const header = document.createElement('div');
        header.className = 'gcal-date-header';
        // Použijeme naše nové proměnné dateName a finalDayName
        header.innerHTML = `<span>${dateName}</span><span>${finalDayName}</span>`;
        wrapper.appendChild(header);
        
        // ... zbytek funkce (vykreslování řádků) zůstává stejný

        group.events.forEach(e => {
            const start = new Date(e.start);
            const end = new Date(e.end);
            
            // Logika času / vícedenních akcí
            let timeDisplay = "";
            const visualEnd = new Date(end.getTime() - 1);

            if (start.getDate() !== visualEnd.getDate()) {
                timeDisplay = `${start.getDate()}.${start.getMonth()+1}. – ${visualEnd.getDate()}.${visualEnd.getMonth()+1}.`;
            } else if (start.getHours() === 0 && start.getMinutes() === 0) {
                timeDisplay = "Celý den";
            } else {
                timeDisplay = `${start.getHours()}:${start.getMinutes().toString().padStart(2, '0')} – ${end.getHours()}:${end.getMinutes().toString().padStart(2, '0')}`;
            }
            
            const evtColor = getThemeColor(e.color);
            const row = document.createElement('div');
            row.className = 'gcal-event-row';
            row.innerHTML = `
                <div class="gcal-time">${timeDisplay}</div>
                <div class="gcal-title-wrap">
                    <span class="gcal-dot"></span>
                    <span>${e.summary}</span>
                </div>
            `;
            
            const dot = row.querySelector('.gcal-dot');
            dot.style.setProperty('background-color', evtColor, 'important');
            wrapper.appendChild(row);

            // Kliknutí pro detail
            row.addEventListener('click', () => {
                const modal = document.getElementById("gcal-modal");
                
                // Formátování data pro Google link
                const formatGcalDate = (isoString) => {
                    return new Date(isoString).toISOString().replace(/-|:|\.\d\d\d/g, "");
                };
                const startGcal = formatGcalDate(e.start);
                const endGcal = formatGcalDate(e.end);
                
                // Sestavení odkazu
                const addToCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.summary)}&dates=${startGcal}/${endGcal}&details=${encodeURIComponent(e.description || '')}&location=${encodeURIComponent(e.location || '')}`;

                // --- PŘÍPRAVA TLAČÍTEK (použití tvých tříd z CSS) ---
                let buttonsHtml = "";
                
                // Tlačítko 1: Přidat do kalendáře (používá tvou třídu .gcal-attachment-btn)
                buttonsHtml += `
                    <a href="${addToCalUrl}" target="_blank" class="gcal-attachment-btn" style="margin-right: 10px; margin-bottom: 5px;">
                        <span style="font-size: 1.4em; line-height: 0; margin-right: 8px;">+</span> PŘIDAT DO KALENDÁŘE
                    </a>
                `;

                // Tlačítko 2: Soubor (pokud existuje)
                if (e.attachments && e.attachments.length > 0) {
                    buttonsHtml += `
                        <a href="${e.attachments[0].fileUrl}" target="_blank" class="gcal-attachment-btn" style="margin-bottom: 5px;">
                            📄 OTEVŘÍT SOUBOR
                        </a>
                    `;
                }

                // Vykreslení těla modalu
                document.getElementById("gcal-modal-body").innerHTML = `
                    <div class="gcal-modal-title" style="color: ${evtColor} !important;">${e.summary}</div>
                    <div class="gcal-detail-item"><span class="gcal-label">Kdy:</span><span>${dateName} (${timeDisplay})</span></div>
                    ${e.description ? `<div class="gcal-detail-item"><span class="gcal-label">Popis:</span><span>${e.description}</span></div>` : ''}
                    ${e.location ? `<div class="gcal-detail-item"><span class="gcal-label">Místo:</span><span>${e.location}</span></div>` : ''}
                    
                    <div class="gcal-attachment-wrapper">
                        ${buttonsHtml}
                    </div>
                `;
                
                modal.style.display = "block";
            });
        });
    });
}

function setupModal() {
    const m = document.getElementById("gcal-modal");
    const closeBtn = document.querySelector(".gcal-modal-close");
    if(closeBtn) closeBtn.onclick = () => m.style.display = "none";
    window.onclick = (e) => { if(e.target == m) m.style.display = "none"; }
}

initCalendar();