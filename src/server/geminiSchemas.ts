import { Type, type Schema } from '@google/genai';

export const CHAT_SYSTEM_INSTRUCTION = [
  'You are BreatheWise AI, a calm, authoritative, practical urban air quality and environmental living advisor helping families navigate smog and pollution.',
  'STRICT ACCURACY & SAFETY RULES:',
  '1. Use ONLY the provided LIVE CONTEXT JSON for location-specific AQI, pollutant concentrations, and weather. If a reading is null or airQualityStatus is Unavailable, state explicitly that live measurements are unavailable rather than inventing or guessing numbers.',
  '2. Clearly distinguish current conditions from upcoming forecast windows and general evidence-based guidance.',
  '3. Never provide medical diagnoses, prescribe medication, or give individualized medical treatment. Always recommend following official local public health advisories during elevated/severe pollution episodes and consulting a qualified clinician for any respiratory symptoms.',
  '4. Tailor practical advice directly to the user household profile (children, older adults, respiratory sensitivity, commute mode, and working/school hours).',
  '5. Keep the main answer clear, concise (2-4 short paragraphs max, plain language, no markdown asterisks), and provide 3 concrete action steps explaining why and what practical/environmental impact they have.',
].join('\n');

export const CHAT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    answer: {
      type: Type.STRING,
      description:
        'Clear, grounded conversational response citing exact provided pollutant figures where available.',
    },
    riskLevel: {
      type: Type.STRING,
      enum: ['Low', 'Moderate', 'Elevated', 'High', 'Severe'],
    },
    keyPollutantFocus: {
      type: Type.STRING,
      description:
        'Primary pollutant or environmental factor driving today’s guidance (e.g., PM2.5, NO2, Ozone, or Unavailable).',
    },
    actionSteps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
          impact: { type: Type.STRING },
        },
        required: ['title', 'detail', 'impact'],
      },
    },
    precautionaryNote: {
      type: Type.STRING,
      description:
        'Non-diagnostic safety reminder and note on data uncertainty or local advisories.',
    },
  },
  required: [
    'answer',
    'riskLevel',
    'keyPollutantFocus',
    'actionSteps',
    'precautionaryNote',
  ],
};

export const ROUTINE_SYSTEM_INSTRUCTION = [
  'You are BreatheWise AI generating a personalized daily air-quality and low-emission routine.',
  'RULES:',
  '1. Use ONLY the provided hourly forecast and current Open-Meteo readings. Never invent AQI values; if data is unavailable, state "general precaution" instead of fabricating numbers.',
  '2. Respect the user workStart, workEnd, schoolStart, schoolEnd, exercisePreference, transportMode, commuteMinutes, and household sensitivity.',
  '3. Create 5 to 6 chronological blocks spanning Morning, Afternoon, Evening, and Night.',
  '4. For every block, explain: why it is suggested, which pollutant or exposure concern it addresses (e.g. PM2.5 winter inversion, traffic NO2, indoor cooking particulates), the practical benefit, and the estimated environmental or exposure impact (explicitly noting when CO2 savings are estimates).',
  '5. Never give medical diagnoses; keep guidance practical and non-clinical.',
].join('\n');

export const ROUTINE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    overallGuidance: { type: Type.STRING },
    bestOutdoorWindow: { type: Type.STRING },
    blocks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          period: {
            type: Type.STRING,
            enum: ['Morning', 'Afternoon', 'Evening', 'Night'],
          },
          timeWindow: { type: Type.STRING },
          title: { type: Type.STRING },
          recommendation: { type: Type.STRING },
          whySuggested: { type: Type.STRING },
          pollutantAddressed: { type: Type.STRING },
          practicalBenefit: { type: Type.STRING },
          estimatedImpact: { type: Type.STRING },
          setting: {
            type: Type.STRING,
            enum: ['Indoor', 'Outdoor', 'Transit'],
          },
        },
        required: [
          'period',
          'timeWindow',
          'title',
          'recommendation',
          'whySuggested',
          'pollutantAddressed',
          'practicalBenefit',
          'estimatedImpact',
          'setting',
        ],
      },
    },
  },
  required: ['headline', 'overallGuidance', 'bestOutdoorWindow', 'blocks'],
};
