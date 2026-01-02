const {ImageAnnotatorClient} = require('@google-cloud/vision');
const {PredictionServiceClient, helpers} = require('@google-cloud/aiplatform');

const vision = new ImageAnnotatorClient();
const aiPlatform = new PredictionServiceClient({apiEndpoint: 'us-central1-aiplatform.googleapis.com'});

exports.scanBook = async (req, res) => {
  // CORS Headers
  res.set('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') {
    res.set('Access-Control-Allow-Methods', 'POST');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Max-Age', '3600');
    res.status(204).send('');
    return;
  }

  let step = "Start";
  try {
    const imageBase64 = req.body.image;
    if (!imageBase64) {
      throw new Error("No 'image' field found in the JSON body.");
    }

    // --- STEP 1: VISION API ---
    step = "Vision API";
    const [textResult] = await vision.textDetection({image: {content: imageBase64}});
    const text = textResult.fullTextAnnotation ? textResult.fullTextAnnotation.text : "";
    const isbnMatch = text.match(/(978|979)[- ]?\d{1,5}[- ]?\d{1,7}[- ]?\d{1,6}[- ]?\d/);
    const isbn = isbnMatch ? isbnMatch[0] : "Unknown";

    // --- STEP 2: VERTEX AI ---
    step = "Vertex AI";
    const projectId = "scantrust-483101";
    const endpointId = "8828549505948319744";
    const endpoint = `projects/${projectId}/locations/us-central1/endpoints/${endpointId}`;

    const instanceValue = helpers.toValue({content: imageBase64});
    
    const [aiResponse] = await aiPlatform.predict({
      endpoint: endpoint,
      instances: [instanceValue], 
    });

    let isFake = false;
    let confidence = 0;

    if (aiResponse.predictions && aiResponse.predictions.length > 0) {
      const pred = helpers.fromValue(aiResponse.predictions[0]);
      if (pred.displayNames && pred.confidences) {
         const fakeIndex = pred.displayNames.indexOf("fake_book");
         if (fakeIndex > -1) {
             isFake = true;
             confidence = pred.confidences[fakeIndex];
         } else {
             isFake = pred.displayNames[0] === "fake_book";
             confidence = pred.confidences[0];
         }
      }
    }

    res.status(200).json({
      isbn: isbn,
      is_fake: isFake,
      confidence: confidence,
      status: "success"
    });

  } catch (error) {
    console.error(`Failed at ${step}:`, error);
    // FIX: Send JSON error instead of text so Frontend doesn't crash
    res.status(500).json({
        status: "error",
        message: `Error in ${step}: ${error.message}`
    });
  }
};
