import type { StudioSettings, ThumbnailOrder } from '../types/studio';

export interface AiAnswer {
  answerEn: string;
  answerHi: string;
}

export const AiService = {
  async askQuestion(
    question: string,
    userName: string,
    latestOrder: ThumbnailOrder | null,
    studioSettings: StudioSettings
  ): Promise<AiAnswer> {
    const res = await fetch('/api/ask-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question,
        userName,
        latestOrder,
        studioSettings,
      }),
    });

    const data = (await res.json()) as {
      answerEn?: string;
      answerHi?: string;
      error?: string;
    };

    if (!res.ok) {
      throw new Error(data.error || 'Could not reach THUMBCRAFT AI.');
    }

    return {
      answerEn: data.answerEn || 'Please check Your Orders for your latest status.',
      answerHi: data.answerHi || 'कृपया अपने ऑर्डर की जानकारी के लिए Your Orders देखें।',
    };
  },
};
