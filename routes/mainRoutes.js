const express = require("express");
const { callGemini, handleGetChats, handleGetContactChats } = require("../controllers/main");
const { callGeminiForVoice } = require("../controllers/voice")
const router = express.Router();

router.get("/", handleGetChats);
router.post("/info", callGemini);
router.post("/contact", handleGetContactChats);
router.post("/call", callGeminiForVoice)

module.exports = router;