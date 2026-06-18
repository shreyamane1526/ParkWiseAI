async function run() {
  try {
    const loginRes = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'officer@demo',
        password: 'demo123'
      })
    });
    
    const loginData = await loginRes.json();
    const token = loginData.data?.token || loginData.token;
    
    const mapDataRes = await fetch('http://localhost:3001/api/map/data', {
      method: 'GET',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}` 
      }
    });
    
    const mapData = await mapDataRes.json();
    
    console.log("=== GIS LAYERS AUDIT ===");
    for (const key of Object.keys(mapData)) {
      const array = mapData[key];
      let details = "";
      if (Array.isArray(array)) {
        details = `length: ${array.length}`;
        // Verify coordinates for first 5 items
        const invalidCoords = array.filter(item => {
          const lat = parseFloat(item.lat);
          const lng = parseFloat(item.lng);
          return isNaN(lat) || isNaN(lng);
        });
        if (invalidCoords.length > 0) {
          details += ` | WARNING: ${invalidCoords.length} items have NaN lat/lng coordinates!`;
        }
      } else if (typeof array === 'object' && array !== null) {
        details = `keys: ${Object.keys(array).join(', ')}`;
        if (array.nodes) {
          const invalidNodes = array.nodes.filter(node => isNaN(parseFloat(node.lat)) || isNaN(parseFloat(node.lng)));
          if (invalidNodes.length > 0) {
            details += ` | WARNING: ${invalidNodes.length} nodes have NaN coordinates!`;
          }
        }
      }
      console.log(`- Layer [${key}]: ${details}`);
    }
  } catch (err) {
    console.error("Diagnostic error:", err.message);
  }
}

run();
