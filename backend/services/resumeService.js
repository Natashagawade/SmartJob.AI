const pdfParse = require('pdf-parse');
const OpenAI = require('openai');

const TECH_SKILLS = [
  'javascript','typescript','python','java','c++','c#','go','rust','swift','kotlin','php','ruby','scala',
  'react','vue','angular','next.js','nuxt','svelte','redux','node.js','express','fastapi','django','flask',
  'spring','rails','laravel','graphql','rest','grpc','websocket',
  'mongodb','postgresql','mysql','redis','elasticsearch','cassandra','sqlite','firebase','dynamodb',
  'docker','kubernetes','aws','azure','gcp','terraform','ansible','jenkins','github actions','ci/cd','linux',
  'machine learning','deep learning','tensorflow','pytorch','scikit-learn','nlp','computer vision','llm',
  'git','agile','scrum','jira','figma','photoshop','html','css','tailwind','sass',
  'data science','data analysis','sql','tableau','power bi','excel','pandas','numpy',
  'devops','microservices','serverless','api','blockchain','cybersecurity','networking',
  'product management','ux','ui','user research','a/b testing',
  'leadership','communication','teamwork','problem solving','critical thinking'
];

function extractKeywordsFromText(text) {
  const l = text.toLowerCase();
  const tech = TECH_SKILLS.filter(k => l.includes(k.toLowerCase()));
  const words = l.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 3);
  const freq = {};
  words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  const top = Object.entries(freq)
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .map(([w]) => w);
  return [...new Set([...tech, ...top])].slice(0, 50);
}

async function analyzeWithOpenAI(text) {
  if (!process.env.OPENAI_API_KEY) return null;
  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an expert resume analyzer. Extract structured information from resumes and return ONLY valid JSON.`,
        },
        {
          role: 'user',
          content: `Analyze this resume and return a JSON object with these exact fields:
{
  "name": "full name or empty string",
  "role": "current/target job role",
  "summary": "2-3 sentence professional summary",
  "skills": ["up to 30 key technical and soft skills"],
  "experience_years": 0,
  "education": "highest degree and field",
  "strengths": ["3-5 key strengths"],
  "suggested_roles": ["5 job titles that match this profile"],
  "ats_score": 70,
  "improvements": ["3 actionable resume improvement tips"]
}

Resume text:
${text.slice(0, 4000)}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 1000,
    });
    const raw = response.choices[0]?.message?.content || '';
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
    return null;
  } catch (e) {
    console.error('OpenAI resume analysis error:', e.message);
    return null;
  }
}

module.exports.parseResume = async (buf) => {
  const d = await pdfParse(buf);
  const text = d.text || '';
  const basicKeywords = extractKeywordsFromText(text);

  // Try OpenAI enhanced analysis
  const aiAnalysis = await analyzeWithOpenAI(text);

  let keywords = basicKeywords;
  let analysis = null;

  if (aiAnalysis) {
    // Merge AI skills with basic extraction
    const aiSkills = (aiAnalysis.skills || []).map(s => s.toLowerCase().trim());
    keywords = [...new Set([...aiSkills, ...basicKeywords])].slice(0, 60);
    analysis = aiAnalysis;
  }

  return {
    text: text.slice(0, 6000),
    keywords,
    analysis,
    pageCount: d.numpages || 1,
    wordCount: text.split(/\s+/).filter(Boolean).length,
  };
};
