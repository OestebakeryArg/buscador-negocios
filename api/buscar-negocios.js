import { GoogleGenAI, Type } from "@google/genai";

const respuestaSchema = {
  type: Type.OBJECT,
  properties: {
    negocios: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nombre: { type: Type.STRING },
          rubro: { type: Type.STRING },
          direccion: { type: Type.STRING },
          localidad: { type: Type.STRING },
          municipio: { type: Type.STRING },
          provincia: { type: Type.STRING },
          telefono: { type: Type.STRING },
          correo: { type: Type.STRING },
          productos: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                nombre: { type: Type.STRING },
                descripcion: { type: Type.STRING },
                precio: { type: Type.NUMBER }
              },
              required: ["nombre", "precio"]
            }
          }
        },
        required: ["nombre", "rubro", "provincia", "productos"]
      }
    }
  },
  required: ["negocios"]
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido. Usá POST." });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "Falta configurar GEMINI_API_KEY en Vercel." });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const {
      consulta = "",
      rubro = "",
      provincia = "",
      municipio = "",
      localidad = ""
    } = req.body || {};

    const prompt = [
      "Generá un listado realista de hasta 6 negocios para prospección comercial o catálogo de prueba.",
      "Usá precios estimados en ARS si no hay certeza.",
      `Consulta/producto: ${consulta || "variado"}`,
      `Rubro: ${rubro || "cualquiera"}`,
      `Provincia: ${provincia || "Buenos Aires"}`,
      `Municipio: ${municipio || "no especificado"}`,
      `Localidad: ${localidad || "no especificada"}`
    ].join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: respuestaSchema
      }
    });

    const parsed = JSON.parse(response.text || '{"negocios":[]}');
    const negocios = Array.isArray(parsed.negocios) ? parsed.negocios : [];
    return res.status(200).json({ negocios });
  } catch (err) {
    console.error("Error en /api/buscar-negocios:", err);
    return res.status(500).json({
      error: "No se pudo consultar a Gemini desde el servidor."
    });
  }
}
