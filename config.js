// API key to pull data from the Blue Alliance
const TBAKey = "V5PkCoY9YEciBF17fpEkwAAco601QQP72A8G891hDbnnCuwYUdabd4SMIc7ACAgW";
// code used to identify which Blue Alliance event to pull data from
const TBAEventCode = "2026tnkn";

let TBATeams = [];
let TBASchedule = [];

function TBACheckReqs() {
    if (!TBAKey) {
        alert("There's no API key entered for use with the Blue Alliance! Please enter it in config.js");
        return false;
    } else if (!TBAEventCode) {
        alert("There's no event code entered for use with the Blue Alliance! Please enter it in config.js");
        return false;
    }

    return true;
}

function TBAGetTeams() {
    let xmlhttp = new XMLHttpRequest();
    let url = "https://www.thebluealliance.com/api/v3/event/" + TBAEventCode + "/teams/simple";
    xmlhttp.open("GET", url, true);
    xmlhttp.setRequestHeader("X-TBA-Auth-Key", TBAKey);
    xmlhttp.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {
            let response = this.responseText;
            TBATeams = JSON.parse(response);
        }
    };
    // Send request
    xmlhttp.send();
}

function TBAGetSchedule() {
    let xmlhttp = new XMLHttpRequest();
    let url = "https://www.thebluealliance.com/api/v3/event/" + TBAEventCode + "/matches/simple";
    xmlhttp.open("GET", url, true);
    xmlhttp.setRequestHeader("X-TBA-Auth-Key", TBAKey);
    xmlhttp.onreadystatechange = function() {
        if (this.readyState == 4 && this.status == 200) {
            let response = this.responseText;
            TBASchedule = JSON.parse(response);
        }
    };
    // Send request
    xmlhttp.send();
}