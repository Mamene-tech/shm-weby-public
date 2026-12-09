function doGet() {
  const calId = "###DOPLN-ID-KALENDARE###";
  const now = new Date();
  
  // nacteni udalosti rok dopredu
  const nextYear = new Date();
  nextYear.setFullYear(now.getFullYear() + 1);
  
  try {
    // volani API
    const response = Calendar.Events.list(calId, {
      timeMin: now.toISOString(),
      timeMax: nextYear.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 250
    });
    
    const events = response.items || [];
    
    const result = events.map(e => {
      // prilohy
      let attachments = [];
      if (e.attachments && e.attachments.length > 0) {
        attachments = e.attachments.map(a => ({
          fileUrl: a.fileUrl,
          title: a.title
        }));
      }

      // uprava-cely den
      let startObj = e.start.dateTime ? new Date(e.start.dateTime) : new Date(e.start.date + "T00:00:00");
      let endObj = e.end.dateTime ? new Date(e.end.dateTime) : new Date(e.end.date + "T00:00:00");

      return {
        summary: e.summary || "Bez názvu",
        description: e.description || "",
        location: e.location || "",
        start: startObj.toISOString(),
        end: endObj.toISOString(),
        color: e.colorId || "",
        attachments: attachments
      };
    });
    
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    // chybova hlaska
    return ContentService.createTextOutput(JSON.stringify([{
      summary: "CHYBA VE SKRIPTU: " + error.message, 
      start: new Date().toISOString(),
      end: new Date().toISOString()
    }])).setMimeType(ContentService.MimeType.JSON);
  }
}