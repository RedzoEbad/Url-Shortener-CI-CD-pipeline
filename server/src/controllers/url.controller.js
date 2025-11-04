const express = require("express");
const router = express.Router();
const validUrl = require("valid-url");
const { URLModel } = require("../models/url.model");
const { generateShortId } = require("../utils");

const baseUrl = process.env.BASEURI;

// Ensure baseUrl exists
if (!baseUrl) {
    console.error("Error: BASEURI is not defined in environment variables.");
    throw new Error("BASEURI environment variable is required.");
}

// Utility: Generate a unique short ID not already in DB
const generateUniqueShortId = async () => {
    let shortId;
    let existingURL;

    do {
        shortId = generateShortId();
        existingURL = await URLModel.findOne({ urlCode: shortId });
    } while (existingURL);

    return shortId;
};

router.post("/shorten", async (req, res) => {
    try {
        console.log("Received request to shorten URL:", req.body);
        const { longUrl, urlCode } = req.body;

        // Validate input
        if (!longUrl) {
            return res.status(400).json({ error: "longUrl is required" });
        }

        // Validate the URL
        if (!validUrl.isUri(longUrl)) {
            return res.status(400).json({ error: "Invalid URL" });
        }

        // Check if a custom short code was provided
        if (urlCode) {
            const existingCode = await URLModel.findOne({ urlCode });
            if (existingCode) {
                return res
                    .status(400)
                    .json({ error: `Code "${urlCode}" already in use. Please choose a different code.` });
            }
        }

        // If the same long URL exists (and no custom code requested), reuse it
        if (!urlCode) {
            const existingURL = await URLModel.findOne({ longUrl });
            if (existingURL) {
                return res.status(200).json({
                    urlCode: existingURL.urlCode,
                    shortUrl: existingURL.shortUrl,
                });
            }
        }

        // Generate a unique short code
        const finalCode = urlCode || (await generateUniqueShortId());
        const shortUrl = `${baseUrl.replace(/\/+$/, "")}/${finalCode}`; // remove trailing slash

        // Save the new mapping
        const newURL = new URLModel({
            urlCode: finalCode,
            longUrl,
            shortUrl,
        });

        await newURL.save();

        res.status(201).json({
            message: "Short URL created successfully",
            urlCode: finalCode,
            shortUrl,
        });
    } catch (error) {
        console.error("Error shortening URL:", error);
        res.status(500).json({ error: "Failed to shorten URL" });
    }
});

module.exports = router;
