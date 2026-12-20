"use strict";

////////////////////////////////////////////////////////////////////////////////

// const express = require("express");
const express = require("express");
const app = express();
const http = require("http").createServer(app);
const cors = require("cors");
const fs = require("fs");
const cron = require("node-cron")
const Netrunner = require("./generatorNetrunner.js");
const Generic = require("./generatorGeneric.js");
const GENERATORS = {
  netrunner: Netrunner,
  generic: Generic,
};
require("dotenv").config();
require("./fonts.js").init();

////////////////////////////////////////////////////////////////////////////////

// Command line arguments
let args = process.argv.slice(2);

// Settings
app.use(function(req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept"
  );
  next();
});
app.use(express.json());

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
    res.send(error("Internal server error"));
  }
});

////////////////////////////////////////////////////////////////////////////////

// Cron job to clear generated images
cron.schedule(process.env.CRON, function() {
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
http.listen(process.env.PORT, function () {
  console.log("Listening on *:".concat(process.env.PORT));
});

////////////////////////////////////////////////////////////////////////////////

async function parseParams(params) {
  if (!params.template) {
    return error("Template not specified");
  }
  params.template = params.template.toString().slice(0,12).toLowerCase();
  if (!GENERATORS[params.template]) {
    return error("Invalid template");
  }
  params.title = params.title ? params.title.toString().slice(0,64) : "";
  const id = params.title.toString().replace(/[^A-Za-z0-9]/g,"");
  // Generate filename
  const fileName = `${Date.now()}.${id ? id : "untitled"}.png`;
  // Generate
  try {
    let data = await GENERATORS[params.template].generate(params, fileName);
    console.log(data);
    return data;
  } catch(e) {
    console.error(e);
    return error("Internal server error");
  }
}

////////////////////////////////////////////////////////////////////////////////

function error(err) {
  return { error: err };
}
