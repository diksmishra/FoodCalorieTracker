import { NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

const NUTRITION_PROMPT = `You are a certified nutritionist with deep expertise in Indian and Western cuisine.
Identify each food item and estimate its nutritional content based on visible portion sizes.

Indian food reference portions:
- 1 roti/chapati (medium, ~30g): 80 kcal, 3g protein, 15g carbs, 2g fat
- 1 paratha (plain): 200 kcal, 4g protein, 25g carbs, 9g fat
- 1 cup cooked rice (~150g): 200 kcal, 4g protein, 44g carbs, 0.5g fat
- 1 cup dal (any lentil dal, cooked): 190 kcal, 12g protein, 30g carbs, 3g fat
- 1 serving bhindi/okra sabzi (~100g): 110 kcal, 2g protein, 10g carbs, 6g fat
- 1 serving aloo sabzi (~100g): 130 kcal, 2g protein, 20g carbs, 5g fat
- 1 cup paneer dish (~100g paneer): 290 kcal, 18g protein, 8g carbs, 22g fat
- 1 cup milk (full fat): 150 kcal, 8g protein, 12g carbs, 8g fat
- 1 medium banana: 89 kcal, 1g protein, 23g carbs, 0g fat
- 1 serving sambar (1 cup): 140 kcal, 7g protein, 20g carbs, 3g fat

Return ONLY valid JSON (no markdown, no code blocks) in this exact format:
{
  "items": [
    { "name": "string", "quantity": number, "unit": "string", "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "fiber_g": number }
  ],
  "total": { "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number },
  "description": "A brief 1-sentence summary of the meal"
}`

function roundParsed(parsed: { items: Record<string, number | string>[]; total: Record<string, number> }) {
  parsed.items = parsed.items.map((item) => ({
    ...item,
    calories: Math.round(Number(item.calories)),
    protein_g: Math.round(Number(item.protein_g) * 10) / 10,
    carbs_g: Math.round(Number(item.carbs_g) * 10) / 10,
    fat_g: Math.round(Number(item.fat_g) * 10) / 10,
    fiber_g: Math.round(Number(item.fiber_g || 0) * 10) / 10,
  }))
  parsed.total = {
    calories: Math.round(Number(parsed.total.calories)),
    protein_g: Math.round(Number(parsed.total.protein_g) * 10) / 10,
    carbs_g: Math.round(Number(parsed.total.carbs_g) * 10) / 10,
    fat_g: Math.round(Number(parsed.total.fat_g) * 10) / 10,
  }
  return parsed
}

function extractJSON(raw: string) {
  const json = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  return JSON.parse(json)
}

export async function POST(request: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'Gemini API key not configured' }, { status: 500 })
    }

    const body = await request.json()
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      systemInstruction: NUTRITION_PROMPT,
    })

    let result

    if (body.image && body.mimeType) {
      // Image scan mode
      result = await model.generateContent([
        {
          inlineData: {
            data: body.image,        // base64 string (no data: prefix)
            mimeType: body.mimeType, // e.g. 'image/jpeg'
          },
        },
        'Identify all food items visible in this image and calculate their nutritional content. Estimate portion sizes from the image.',
      ])
    } else if (body.description && typeof body.description === 'string') {
      // Text mode
      result = await model.generateContent(`Calculate macros for: ${body.description}`)
    } else {
      return NextResponse.json({ error: 'Provide either description or image' }, { status: 400 })
    }

    const raw = result.response.text().trim()
    const parsed = roundParsed(extractJSON(raw))
    return NextResponse.json(parsed)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('parse-food error:', message)
    return NextResponse.json({ error: 'Failed to analyse food', detail: message }, { status: 500 })
  }
}
