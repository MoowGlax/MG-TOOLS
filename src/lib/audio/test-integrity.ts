import { EFFECTS } from './registry';

export function runIntegrityCheck() {
    console.log("Running Audio Library Integrity Check...");
    
    // Check Registry
    if (!EFFECTS || EFFECTS.length === 0) {
        console.error("FAIL: Registry is empty");
        return;
    }
    console.log(`PASS: Registry contains ${EFFECTS.length} effects`);
    
    // Check Metadata
    const ids = new Set();
    let hasError = false;
    
    EFFECTS.forEach(e => {
        if (!e.id || !e.name || !e.description) {
            console.error(`FAIL: Effect missing metadata: ${JSON.stringify(e)}`);
            hasError = true;
        }
        if (ids.has(e.id)) {
            console.error(`FAIL: Duplicate ID ${e.id}`);
            hasError = true;
        }
        ids.add(e.id);
        
        if (!e.createChain) {
             console.error(`FAIL: Effect ${e.id} missing createChain function`);
             hasError = true;
        }
    });
    
    if (!hasError) {
        console.log("PASS: Metadata validation");
    }
    
    console.log("Integrity Check Complete.");
}
