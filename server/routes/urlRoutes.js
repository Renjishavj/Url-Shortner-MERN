const express = require("express");
const router = express.Router();
const shortid = require("shortid");
const Url = require("../models/Url");


router.post("/shorten", async (req, res) => {
  const { longUrl } = req.body;

  if (!longUrl) {
    return res.status(400).json({ message: "Long URL is required" });
  }

  try {
    
    let existing = await Url.findOne({ longUrl });
    if (existing) {
      return res.json({
        shortUrl: `${req.protocol}://${req.get("host")}/${existing.shortCode}`,
      });
    }

    
    const shortCode = shortid.generate();

    
    const newUrl = new Url({ longUrl, shortCode });
    await newUrl.save();

    res.json({
      shortUrl: `${req.protocol}://${req.get("host")}/${shortCode}`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});


router.get("/:shortCode", async (req, res) => {
  try {
    const { shortCode } = req.params;
    const url = await Url.findOne({ shortCode });

    if (url) {
      return res.redirect(url.longUrl);
    } else {
      return res.status(404).json({ message: "URL not found" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
