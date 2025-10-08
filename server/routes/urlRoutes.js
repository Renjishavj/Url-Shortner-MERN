const express = require("express");
const router = express.Router();
const shortid = require("shortid");
const Url = require("../models/Url");


router.post("/shorten", async (req, res) => {
  const { longUrl } = req.body;
  if (!longUrl) return res.status(400).json({ message: "Long URL required" });

  try {
    let existing = await Url.findOne({ longUrl });
    if (existing) {
      return res.json({
        shortUrl: `${req.protocol}://${req.get("host")}/${existing.shortCode}`,
        clicks: existing.clicks, 
      });
    }

    const shortCode = shortid.generate();
    const newUrl = new Url({ longUrl, shortCode });
    await newUrl.save();

    res.json({
      shortUrl: `${req.protocol}://${req.get("host")}/${shortCode}`,
      clicks: newUrl.clicks,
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
      url.clicks += 1; 
      await url.save();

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
