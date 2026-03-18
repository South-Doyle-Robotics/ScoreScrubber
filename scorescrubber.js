const matchLength = 160;
const autoLength = 20;
const endgameLength = 30;

let keybinds = new Map();
let player = null;
let framerate = 0;

let autoStartFrame = -1;
let teleopStartFrame = -1;
let shotMap = new Map();
let selectMatchType = "qm";
let selectRed = true;
let selectPos = 1;
let teamNumber = 0;
let teamName = "";

let autoClimbV;
let autoV;
let neutralV;
let oppsV;
let climbV;
let citrusV;
let driverV;
let speedV;
let bumpV;
let trenchV;
let immoV;
let tippyV;
let defendedV;
let penaltiesV;
let percentV;
let reviewV;
let commentV;

let matchInfoValid = false;
let videoValid = false;

function initialize() {
    player = document.getElementById("player");

    document.getElementById("vidInput").addEventListener('change', async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const mi = await MediaInfo.mediaInfoFactory({
            format: "object",
            locateFile: (path) => "MediaInfoModule.wasm"
        });
        
        const getSize = () => file.size;
        const readChunk = (chunkSize, offset) =>
            new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (event) => resolve(new Uint8Array(event.target.result));
                reader.onerror = reject;
                reader.readAsArrayBuffer(file.slice(offset, offset + chunkSize));
            });

        const result = await mi.analyzeData(getSize, readChunk);
        
        const videoTrack = result.media.track.find(t => t['@type'] === 'Video');
        framerate = parseFloat(videoTrack.FrameRate);

        const url = URL.createObjectURL(file);
        player.src = url;
        player.load();

        shotMap.clear();
    });

    let keyBoundElements = document.querySelectorAll("[data-key]");
    for (let i = 0; i < keyBoundElements.length; i++) {
        let element = keyBoundElements[i];
        let key = element.getAttribute("data-key");
        if (keybinds.has(key)) {
            keybinds.get(key).push(element);
        } else {
            keybinds.set(key, [element]);
        }
    }
    document.addEventListener("keypress", keyPressed);

    document.getElementById("scID").addEventListener("change", updateMatchInfo);

    let matchType = document.getElementsByName("matchType");
    for (let i = 0; i < matchType.length; i++) {
        let element = matchType[i];
        element.addEventListener("change", (ev) => {
            selectMatchType = ev.target.value;
            updateMatchInfo();
        });
    }
    
    document.getElementById("matchNum").addEventListener("change", updateMatchInfo);
    
    let dsPos = document.getElementsByName("dsPos");
    for (let i = 0; i < dsPos.length; i++) {
        let element = dsPos[i];
        element.addEventListener("change", (ev) => {
            selectRed = ev.target.value.startsWith("red");
            selectPos = parseInt(ev.target.value.at(-1));
            updateMatchInfo();
        });
    }

    player.addEventListener("seeked", updateEverything);
    player.addEventListener("loadedmetadata", () => {
        populateEverything();
        updateEverything();
    });
    player.requestVideoFrameCallback(frameRendered);

    document.getElementById("markAuto").addEventListener("click", markAuto);
    document.getElementById("markTeleop").addEventListener("click", markTeleop);
    document.getElementById("prev").addEventListener("click", prev);
    document.getElementById("next").addEventListener("click", next);
    document.getElementById("highlights").addEventListener("change", (ev) => {
        let list = ev.target;
        let frame = list.options[list.selectedIndex].frame + 1;
        player.currentTime = frame / framerate;
        updateEverything();
    });

    document.getElementById("shot").addEventListener("click", shot);
    document.getElementById("unshot").addEventListener("click", unshot);
    document.getElementById("clearShots").addEventListener("click", clearShots);
    document.getElementById("clearShotsAll").addEventListener("click", clearShotsAll);

    // the slog begins

    let autoClimbStatus = document.getElementsByName("autoClimbStatus");
    for (let i = 0; i < autoClimbStatus.length; i++) {
        let element = autoClimbStatus[i];
        element.addEventListener("change", (ev) => {
            autoClimbV = ev.target.value;
        });
    }

    document.getElementById("wonAuto").addEventListener("change", (ev) => {autoV = ev.target.checked ? "1" : "0"});
    document.getElementById("passedNeutral").addEventListener("change", (ev) => {neutralV = ev.target.checked ? "1" : "0"});
    document.getElementById("passedOpps").addEventListener("change", (ev) => {oppsV = ev.target.checked ? "1" : "0"});

    let climbStatus = document.getElementsByName("climbStatus");
    for (let i = 0; i < climbStatus.length; i++) {
        let element = climbStatus[i];
        element.addEventListener("change", (ev) => {
            climbV = ev.target.value;
        });
    }

    let citrusRanking = document.getElementsByName("citrusRanking");
    for (let i = 0; i < citrusRanking.length; i++) {
        let element = citrusRanking[i];
        element.addEventListener("change", (ev) => {
            citrusV = ev.target.value;
        });
    }

    let driverSkill = document.getElementsByName("driverSkill");
    for (let i = 0; i < driverSkill.length; i++) {
        let element = driverSkill[i];
        element.addEventListener("change", (ev) => {
            driverV = ev.target.value;
        });
    }

    let speedRating = document.getElementsByName("speedRating");
    for (let i = 0; i < speedRating.length; i++) {
        let element = speedRating[i];
        element.addEventListener("change", (ev) => {
            speedV = ev.target.value;
        });
    }

    document.getElementById("crossedBump").addEventListener("change", (ev) => {bumpV = ev.target.checked ? "1" : "0"});
    document.getElementById("crossedTrench").addEventListener("change", (ev) => {trenchV = ev.target.checked ? "1" : "0"});
    document.getElementById("immobilized").addEventListener("change", (ev) => {immoV = ev.target.checked ? "1" : "0"});
    document.getElementById("tippy").addEventListener("change", (ev) => {tippyV = ev.target.checked ? "1" : "0"});
    document.getElementById("defended").addEventListener("change", (ev) => {defendedV = ev.target.checked ? "1" : "0"});
    document.getElementById("penalties").addEventListener("change", (ev) => {penaltiesV = ev.target.checked ? "1" : "0"});

    document.getElementById("scorePercentage").addEventListener("change", (ev) => {percentV = ev.target.value;});
    
    document.getElementById("reviewNeeded").addEventListener("change", (ev) => {reviewV = ev.target.checked ? "1" : "0"});

    document.getElementById("comments").addEventListener("change", (ev) => {commentV = ev.target.value;});

    document.getElementById("genqr").addEventListener("click", genQR);
    document.getElementById("copyData").addEventListener("click", copyData);
    document.getElementById("copyShotData").addEventListener("click", copyShotData);
    document.getElementById("resetEverything").addEventListener("click", resetEverything);

    // the slog ends

    // document.getElementById("bpsStart").addEventListener("change", updateEverything);
    // document.getElementById("bpsEnd").addEventListener("change", updateEverything);
    
    if (TBACheckReqs()) {
        TBAGetTeams();
        TBAGetSchedule();
    }

    resetMatchInfo();
}

function validateEverything() {
    validateMatchInfo();
    validateVideo();
}

function validateMatchInfo() {
    let valid = true;

    if (!teamNumber) {
        valid = false;
    } else if (document.getElementById("scID").value == "") {
        valid = false;
    } else if (document.getElementById("matchNum").value == "") {
        valid = false;
    }

    matchInfoValid = valid;
}

function validateVideo() {
    let valid = true;

    if (!matchInfoValid) {
        valid = false;
    } else if (player.readyState < 1) {
        valid = false;
    }
    
    videoValid = valid;
}

function changeIt(id) {
    document.getElementById(id).dispatchEvent(new Event("change"));
}

function resetMatchInfo() {
    autoStartFrame = -1;
    teleopStartFrame = -1;
    teamNumber = 0;
    document.getElementById("eventCode").innerHTML = "Event Code: " + TBAEventCode;
    document.getElementById("mtQual").checked = true;
    document.getElementById("matchNum").value = "";
    document.getElementById("dsRed1").checked = true;
    document.getElementById("yippieData").style.display = "none";

    document.getElementById("vidInput").value = "";

    document.getElementById("acsNA").checked = true;
    changeIt("acsNA");
    document.getElementById("wonAuto").checked = false;
    changeIt("wonAuto");

    document.getElementById("passedNeutral").checked = false;
    changeIt("passedNeutral");
    document.getElementById("passedOpps").checked = false;
    changeIt("passedOpps");

    document.getElementById("csNA").checked = true;
    changeIt("csNA");

    document.getElementById("cr3").checked = true;
    changeIt("cr3");
    document.getElementById("dsNA").checked = true;
    changeIt("dsNA");
    document.getElementById("sr3").checked = true;
    changeIt("sr3");
    document.getElementById("crossedBump").checked = false;
    changeIt("crossedBump");
    document.getElementById("crossedTrench").checked = false;
    changeIt("crossedTrench");
    document.getElementById("immobilized").checked = false;
    changeIt("immobilized");
    document.getElementById("tippy").checked = false;
    changeIt("tippy");
    document.getElementById("defended").checked = false;
    changeIt("defended");
    document.getElementById("penalties").checked = false;
    changeIt("penalties");
    document.getElementById("scorePercentage").value = "";
    changeIt("scorePercentage");
    document.getElementById("reviewNeeded").checked = false;
    changeIt("reviewNeeded");
    document.getElementById("comments").value = "";
    changeIt("comments");
}

function updateMatchInfo() {
    let matchNum = parseInt(document.getElementById("matchNum").value);
    
    teamNumber = 0;
    for (let i = 0; i < TBASchedule.length; i++) {
        let match = TBASchedule[i];
        if (match.match_number != matchNum) {
            continue;
        }
        
        if (match.comp_level != selectMatchType) {
            continue;
        }
        
        let teams = selectRed ? match.alliances.red.team_keys : match.alliances.blue.team_keys;
        teamNumber = parseInt(teams[selectPos - 1].slice(3));
        break;
    }

    populateEverything();
}

function populateEverything() {
    validateEverything();
    populateMatchInfo();
}

function populateMatchInfo() {
    document.getElementById("yippieData").style.display = matchInfoValid ? "" : "none";
    document.getElementById("scoreTrackingPanel").style.display = matchInfoValid ? "" : "none";
    document.getElementById("videoFeaturePanel").style.display = videoValid ? "" : "none";
    document.getElementById("dataPanel").style.display = videoValid ? "" : "none";
    
    teamName = "Unknown";
    if (matchInfoValid) {
        let nameKey = "frc" + teamNumber.toString();
        for (let i = 0; i < TBATeams.length; i++) {
            let team = TBATeams[i];
            if (team.key == nameKey) {
                teamName = team.nickname;
                break;
            }
        }
    }
    
    document.getElementById("teamName").innerHTML = "Team " + teamNumber.toString() + " - " + teamName.toString();
}

function keyPressed(event) {
    if (keybinds.has(event.code)) {
        let bind = keybinds.get(event.code);
        for (let i = 0; i < bind.length; i++) {
            bind[i].click();
        }
    }
}

function currentFrame() {
    return Math.floor(player.currentTime * framerate);
}

function mapSorter(a, b) {
    return a[0] - b[0];
}

function stageForFrame(frame) {
    if (frame < teleopStartFrame) {
        return "auto";
    } else if ((frame - teleopStartFrame) / framerate < matchLength - autoLength - endgameLength) {
        return "teleop";
    } else {
        return "endgame";
    }
}

function autoScore() {
    let total = 0;
    for (const [frame, value] of shotMap) {
        if (stageForFrame(frame) == "auto") {
            total += value;
        }
    }
    return total;
}

function teleopScore() {
    let total = 0;
    for (const [frame, value] of shotMap) {
        if (stageForFrame(frame) == "teleop") {
            total += value;
        }
    }
    return total;
}

function endgameScore() {
    let total = 0;
    for (const [frame, value] of shotMap) {
        if (stageForFrame(frame) == "endgame") {
            total += value;
        }
    }
    return total;
}

function frameRendered() {
    updateEverything();
    player.requestVideoFrameCallback(frameRendered);
}

function updateEverything() {
    updateFrameInfo();
    updateStats();
    updateHighlights();
    updateAverageBPS();
}

function updateFrameInfo() {
    let frameInfo = document.getElementById("frameInfo");
    frameInfo.innerHTML = "";
    frameInfo.innerHTML += "<b>Framerate:</b> " + framerate;
    frameInfo.innerHTML += " <b>Total Frames:</b> " + Math.floor(player.duration * framerate);
    frameInfo.innerHTML += "<br><b>Current Frame:</b> " + Math.floor(player.currentTime * framerate);
    frameInfo.innerHTML += " <b>Current Time:</b> " + player.currentTime;
    frameInfo.innerHTML += " <br><b>Auto Start Frame:</b> " + ((autoStartFrame == -1) ? "NONE" : autoStartFrame);
    frameInfo.innerHTML += " <br><b>Teleop Start Frame:</b> " + ((teleopStartFrame == -1) ? "NONE" : teleopStartFrame);
}

function updateStats() {
    let frame = currentFrame();
    let stats = document.getElementById("stats");
    stats.innerHTML = "Shots (frame): " + (shotMap.has(frame) ? shotMap.get(frame).toString() : "0");
    let autoTotal = autoScore();
    let teleopTotal = teleopScore();
    let endgameTotal = endgameScore();
    let total = autoTotal + teleopTotal + endgameTotal;

    stats.innerHTML += "<br>Shots (total): " + total.toString();
    stats.innerHTML += "<br>Shots (auto): " + autoTotal.toString();
    stats.innerHTML += "<br>Shots (teleop): " + teleopTotal.toString();
    stats.innerHTML += "<br>Shots (endgame): " + endgameTotal.toString();
}

function updateHighlights() {
    let highlights = document.getElementById("highlights");
    highlights.innerHTML = "";

    let listMap = new Map([...shotMap].sort(mapSorter));
    for (const [frame, value] of listMap) {
        let option = document.createElement("option");
        option.frame = frame;
        option.innerHTML = "Frame " + frame + " (" + stageForFrame(frame) + "): ";
        option.innerHTML += value.toString() + " shots";
        highlights.appendChild(option);
    }
}

function updateAverageBPS() {
    /* let bpsAverage = document.getElementById("bpsAverage");
    let start = parseInt(document.getElementById("bpsStart").value);
    let end = parseInt(document.getElementById("bpsEnd").value);
    if (start == NaN || end == NaN || start < 0 || end < 0 || end - start < 1) {
        bpsAverage.innerHTML = "";
        bpsAverage.innerHTML += "Average shots/sec: 0";
        bpsAverage.innerHTML += "<br>Average scores/sec: 0";
        bpsAverage.innerHTML += "<br>Average misses/sec: 0";
    }
    
    let total = 0;
    let shots = new Map([...shotMap].sort(mapSorter));
    for (const [frame, value] of shots) {
        if (frame < start || frame > end) {
            continue;
        }
        
        total += value;
    }
    let scoreRate = total / ((end - start) / framerate);

    total = 0;
    let misses = new Map([...missMap].sort(mapSorter));
    for (const [frame, value] of misses) {
        if (frame < start || frame > end) {
            continue;
        }
        
        total += value;
    }
    let missRate = total / ((end - start) / framerate);

    bpsAverage.innerHTML = "";
    bpsAverage.innerHTML += "Average shots/sec: " + (scoreRate + missRate);
    bpsAverage.innerHTML += "<br>Average scores/sec: " + scoreRate;
    bpsAverage.innerHTML += "<br>Average misses/sec: " + missRate; */
}

function markAuto() {
    autoStartFrame = currentFrame();
    updateEverything();
}

function markTeleop() {
    teleopStartFrame = currentFrame();
    updateEverything();
}

function prev() {
    player.currentTime -= 1 / framerate;
    updateEverything();
}

function next() {
    player.currentTime += 1 / framerate;
    updateEverything();
}

function shot() {
    let frame = currentFrame();
    if (shotMap.has(frame)) {
        shotMap.set(frame, shotMap.get(frame) + 1);
    } else {
        shotMap.set(frame, 1);
    }

    updateEverything();
}

function unshot() {
    let frame = currentFrame();
    if (shotMap.has(frame)) {
        shotMap.set(frame, shotMap.get(frame) - 1);
        if (shotMap.get(frame) == 0) {
            shotMap.delete(frame);
        }
    }

    updateEverything();
}

function clearShots() {
    let frame = currentFrame();
    shotMap.delete(frame);
    updateEverything();
}

function clearShotsAll() {
    if (confirm("Really delete all marked shots?")) {
        let frame = currentFrame();
        shotMap.clear();
        updateEverything();
    }
}

function getData() {
    let data = document.getElementById("scID").value;
    data += '\t' + TBAEventCode;
    data += '\t' + selectMatchType;
    data += '\t' + document.getElementById("matchNum").value;
    data += '\t' + (selectRed ? 'r' : 'b') + selectPos.toString();
    data += '\t' + teamNumber.toString();
    data += '\t' + framerate.toString();
    data += '\t' + autoClimbV;
    data += '\t' + autoV;
    data += '\t' + neutralV;
    data += '\t' + oppsV;
    data += '\t' + climbV;
    data += '\t' + citrusV;
    data += '\t' + driverV;
    data += '\t' + speedV;
    data += '\t' + bumpV;
    data += '\t' + trenchV;
    data += '\t' + immoV;
    data += '\t' + tippyV;
    data += '\t' + defendedV;
    data += '\t' + penaltiesV;
    
    if (percentV != "") {
        data += '\t'+ percentV;
    } else {
        data += "\t0";
    }

    data += '\t' + reviewV;
    data += '\t' + autoScore().toString();
    data += '\t' + teleopScore().toString();
    data += '\t' + endgameScore().toString();

    if (commentV != "") {
        data += '\t' + commentV;
    }

    return data;
}

function getShotData() {
    let data = "";
    let shots = new Map([...shotMap].sort(mapSorter));
    for (const [frame, value] of shots) {
        if (data != "") {
            data += '\n';
        }
        data += frame.toString() + '\t' + value.toString();
        data += '\t' + selectMatchType;
        data += '\t' + document.getElementById("matchNum").value;
        data += '\t' + teamNumber.toString();
    }
    return data;
}

function checkFrameStarts() {
    if (autoStartFrame == -1) {
        alert("Please mark the start frame of the autonomous period using the \"Mark Auto Start Frame\" button.");
        return false;
    } else if (teleopStartFrame == -1) {
        alert("Please mark the start frame of the teleoperated period using the \"Mark Teleop Start Frame\" button.");
        return false;
    }

    return true;
}

function genQR() {
    let element1 = document.getElementById("qrCode");
    let element2 = document.getElementById("qrCodeData");
    element1.innerHTML = "";
    element2.innerHTML = "";

    if (!checkFrameStarts()) {
        return;
    }

    let options = {
        correctLevel: QRCode.CorrectLevel.L,
        quietZone: 15,
        quietZoneColor: "#FFFFFF"
    };

    new QRCode(element1, options).makeCode(getData());
    if (shotMap.size > 0) {
        new QRCode(element2, options).makeCode(getShotData());
    } else {
        element2.innerHTML = "NO DATA";
    }
}

function copyData() {
    if (!checkFrameStarts()) {
        return;
    }

    navigator.clipboard.writeText(getData());
}

function copyShotData() {
    if (!checkFrameStarts()) {
        return;
    }

    navigator.clipboard.writeText(getShotData());
}

function resetEverything() {
    if (confirm("Clear all data and start over?")) {
        shotMap.clear();
        player.removeAttribute("src");
        player.load();
        resetMatchInfo();
        populateEverything();
    }
}

window.addEventListener("load", initialize);