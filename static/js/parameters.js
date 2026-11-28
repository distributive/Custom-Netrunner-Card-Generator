$(document).ready(function () {
  $("#parameters :input").change(updateConditionalParameters);
  $("#parameters").on("submit", submit);
  // loadParameters(); // Assumes GET action
  updateConditionalParameters();
  let examples = ["Behold", "EventHorizon", "Illumination", "LongevitySerum", "PerfectRecall", "Revolver", "TheTungstenTailor"];
  $("#preview").attr("src", `/static/img/example.${examples[Math.floor(Math.random() * examples.length)]}.png`);
  console.log($("#preview").attr("src"));
});

////////////////////////////////////////////////////////////////////////////////

// function loadParameters() {
//   window.location.search.substring(1).split("&").forEach((param) => {
//     [key, value] = param.split(/=(.*)/s);
//     $(`#${key}`).val(decodeURI(value
//       .replaceAll("+"," ")
//       .replaceAll("%21","!")
//       .replaceAll("%23","#")
//       .replaceAll("%24","$")
//       .replaceAll("%26","&")
//       .replaceAll("%27","'")
//       .replaceAll("%28","(")
//       .replaceAll("%29",")")
//       .replaceAll("%2A","*")
//       .replaceAll("%2B","+")
//       .replaceAll("%2C",",")
//       .replaceAll("%2F","/")
//       .replaceAll("%3A",":")
//       .replaceAll("%3B",";")
//       .replaceAll("%3D","=")
//       .replaceAll("%3F","?")
//       .replaceAll("%40","@")
//       .replaceAll("%5B","[")
//       .replaceAll("%5D","]")
//     ));
//   });
// }

////////////////////////////////////////////////////////////////////////////////

function updateConditionalParameters() {
  let faction = $("#faction").val();
  let side = [
    "haas-bioroid", "jinteki", "nbn", "weyland-consortium", "neutral-corp"
  ].includes(faction) ? "corp" : "runner";
  let cardType = side == "corp"
    ? $("#corp-card-type").val()
    : $("#runner-card-type").val();
  // Styling
  $("#parameters")
    .removeClass("side-runner")
    .removeClass("side-runner")
    .addClass(`side-${side}`)
    .removeClass("type-runner-identity")
    .removeClass("type-event")
    .removeClass("type-hardware")
    .removeClass("type-program")
    .removeClass("type-resource")
    .removeClass("type-corp-identity")
    .removeClass("type-agenda")
    .removeClass("type-asset")
    .removeClass("type-ice")
    .removeClass("type-operation")
    .removeClass("type-upgrade")
    .addClass(`type-${cardType}`);
  // Side
  if (side == "corp") {
    $("#corp-card-type").show();
    $("#runner-card-type").hide();
  } else {
    $("#corp-card-type").hide();
    $("#runner-card-type").show();
  }
  // Identities
  if (cardType == "corp-identity" || cardType == "runner-identity") {
    $("#min-deck-size").show();
    $("#max-influence").show();
    $("#influence-cost").hide();
    $("#uniqueness").hide();
    if (side == "runner") {
      $("#base-link").show();
      $("#base-mu").show();
    }
  } else {
    $("#min-deck-size").hide();
    $("#max-influence").hide();
    $("#influence-cost").show();
    $("#uniqueness").show();
    $("#base-link").hide();
    $("#base-mu").hide();
  }
  // Costs
  if (cardType == "event" || cardType == "operation") {
    $("#play-cost").show();
  } else {
    $("#play-cost").hide();
  }
  if (["hardware", "program", "resource"].includes(cardType)) {
    $("#install-cost").show();
  } else {
    $("#install-cost").hide();
  }
  if (["asset", "ice", "upgrade"].includes(cardType)) {
    $("#rez-cost").show();
  } else {
    $("#rez-cost").hide();
  }
  if (["asset", "ice", "operation", "upgrade"].includes(cardType)) {
    $("#trash-cost").show();
  } else {
    $("#trash-cost").hide();
  }
  // Strength
  if (cardType == "program" || cardType == "ice") {
    $("#strength").show();
  } else {
    $("#strength").hide();
  }
  // Programs
  if (cardType == "program") {
    $("#mu-cost").show();
  } else {
    $("#mu-cost").hide();
  }
  // Agendas
  if (cardType == "agenda") {
    $("#advancement-requirement").show();
    $("#agenda-points").show();
  } else {
    $("#advancement-requirement").hide();
    $("#agenda-points").hide();
  }
}

////////////////////////////////////////////////////////////////////////////////

let POLL;

function submit(e) {
  e.preventDefault();
  if (POLL) {
    return;
  }
  POLL = "pending";
  $("#submit").attr("disabled", "disabled");
  const params = {};
  params.faction = $("#faction").val();
  params.side = [
    "haas-bioroid", "jinteki", "nbn", "weyland-consortium", "neutral-corp"
  ].includes(params.faction) ? "corp" : "runner";
  params.cardType = params.side == "corp"
    ? $("#corp-card-type").val()
    : $("#runner-card-type").val();
  params.minDeckSize = $("#min-deck-size").val();
  params.influence = ["runner-identity", "corp-identity"].includes(params.cardType)
    ? $("#max-influence").val()
    : $("#influence-cost").val();
  params.advancementRequirement = $("#advancement-requirement").val();
  params.agendaPoints = $("#agenda-points").val();
  params.baseLink = $("#base-link").val();
  params.mu = params.cardType == "runner-identity"
    ? $("#base-mu").val()
    : $("#mu-cost").val();
  params.cost = ["event", "operation"].includes(params.cardType) ? $("#play-cost").val()
           : ["hardware", "program", "resource"].includes(params.cardType) ? $("#install-cost").val()
           : $("#rez-cost").val();
  params.trashCost = $("#trash-cost").val();
  params.strength = $("#strength").val();
  params.uniqueness = $("#uniqueness").is(":checked");
  params.title = $("#title").val();
  params.subtypes = $("#subtypes").val();
  params.text = $("#text").val();
  params.flavourText = $("#flavour-text").val();
  params.illustrator = $("#illustrator").val();
  params.artLink = $("#artLink").val();
  params.artX = $("#artX").val();
  params.artY = $("#artY").val();
  params.artW = $("#artW").val();
  params.artR = $("#artR").val();
  $.ajax({
    type: "POST",
    url: "http://localhost:8080/generate",
    data: JSON.stringify(params),
    contentType: "application/json",
    dataType: "text",
    timeout: 10000,
    success: function (data) {
      POLL = setInterval(function() {
        if (!$("#preview").attr("src")) {
          $("#preview").attr("src", `/static/generated/${data}`);
          setTimeout(function() { $("#preview").removeClass("loading"); }, 10);
          clearInterval(POLL);
          POLL = null;
          setTimeout(function() {
            $("#submit").removeAttr("disabled");
          }, 1000);
        }
      }, 10);
    },
    error: function (xhr, ajaxOptions, err) {
      console.error(err);
    }
  });
  $("#preview").addClass("loading");
  setTimeout(function() { $("#preview").attr("src", ""); }, 500);
}
