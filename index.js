const express = require("express");
const app = express();
const http = require("http").createServer(app);
const cors = require("cors");
const fs = require("fs");
const cron = require("node-cron")
const G = require("./generator.js");

////////////////////////////////////////////////////////////////////////////////

// Command line arguments
let args = process.argv.slice(2);

// Settings
app.use(function(req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  next();
});
app.use(express.json());

// Set port to listen to
let port = args[0] ? parseInt(args[0]) : 8080;

// Trust proxies
app.set("trust proxy", true);

// Static path
app.use("/static", express.static("static"));

// Post listener
app.post("*", async function(req, res) {
  try {
    let data = await parseParams(req.body);
    res.send(data);
  } catch(e) {
    res.send({ error: "Internal server error" });
  }
});

////////////////////////////////////////////////////////////////////////////////

// Cron job to clear generated images
cron.schedule("* * * * *", function() {
  let path = "".concat(__dirname, "/static/generated");
  let tmstamp = Date.now();
  let files = fs.readdirSync(path);
  files.forEach(function(fileName) {
    fs.stat(`${path}/${fileName}`, function(err, stats) {
      if (err) {
        console.error(err);
      } else if (tmstamp - stats.atimeMs > 120000) {
        fs.unlink(`${path}/${fileName}`, function() {});
      }
    });
  });
});

// Error catching
app.use(function (err, req, res, next) {
  // Log error
  console.error("Error detected:");
  console.error(err.stack);
  console.error();
  // Send response
  res.writeHead(302, { "Location": "/" });
  res.end();
});

// Run server
http.listen(port, function () {
  console.log("Listening on *:".concat(port));
});

////////////////////////////////////////////////////////////////////////////////

async function parseParams(params) {
  let id = params.title.replace(/[^A-Za-z0-9]/g,"");
  // Generate filename
  let fileName = `${Date.now()}.${id ? id : "untitled"}.png`;
  // Generate
  try {
    // Allow width to be a percentage
    params.artW = params.artW ? params.artW.toString().trim().slice(0,16) : null;
    let artW = params.artW ? params.artW.match(/\d+ *% *$/) ? `${params.artW.match(/\d+/)[0]}%` : parseInt(params.artW) : null;
    // Generate
    await G.generate(
      fileName,
      params.faction ? params.faction.toString().slice(0,32) : null,
      params.cardType ? params.cardType.toString().slice(0,32) : null,
      params.cost ? parseInt(params.cost.toString().slice(0,4)) : 0,
      params.mu ? parseInt(params.mu.toString().slice(0,4)) : 0,
      params.strength ? parseInt(params.strength.toString().slice(0,4)) : 0,
      params.agendaPoints ? parseInt(params.agendaPoints.toString().slice(0,4)) : 0,
      params.advancementRequirement ? parseInt(params.advancementRequirement.toString().slice(0,4)) : 0,
      params.trashCost ? parseInt(params.trashCost.toString().slice(0,4)) : null,
      params.influence ? parseInt(params.influence.toString().slice(0,4)) : 0,
      params.minDeckSize ? parseInt(params.minDeckSize.toString().slice(0,4)) : "",
      params.baseLink ? parseInt(params.baseLink.toString().slice(0,4)) : "",
      params.uniqueness ? params.uniqueness.toString().trim().slice(0,4).toLowerCase() == "true" : false,
      params.title ? params.title.toString().slice(0,1024) : "",
      params.subtypes ? params.subtypes.toString().slice(0,512) : "",
      params.text ? params.text.toString().slice(0,2048) : "",
      params.flavourText ? params.flavourText.toString().slice(0,1024) : "",
      params.illustrator ? params.illustrator.toString().slice(0,1024) : "",
      params.artLink ? params.artLink.toString().slice(0,2048) : "",
      params.artX ? parseInt(params.artX.toString().slice(0,16)) : 0,
      params.artY ? parseInt(params.artY.toString().slice(0,16)) : 0,
      artW,
      params.artR ? parseInt(params.artR.toString().slice(0,16)) : 0
    );
    return { fileName: fileName };
  } catch(e) {
    console.error(e);
    return { error: e.toString() };
  }
}
