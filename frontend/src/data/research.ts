import type { ResearchContent } from '../types/content';

export const research: ResearchContent = {
  statement:
    'I am a software engineer and aspiring researcher. My questions come from problems I have worked on: traffic systems that run on paper, learning tools that shut some students out, and language technology that does not understand Amharic.',
  topics: [
    'Artificial intelligence',
    'machine learning',
    'intelligent transportation systems',
    'natural language processing',
    'accessible technology',
    'human-computer interaction',
  ],
  interests: [
    {
      id: 'low-resource-nlp',
      title: 'Natural language processing for low-resource languages',
      description:
        'Amharic is spoken by tens of millions of people but has limited labeled data. I am interested in how multilingual models transfer to it.',
    },
    {
      id: 'transportation',
      title: 'Intelligent transportation systems',
      description:
        'How data from routes, payments and traffic workflows could help cities manage roads and public transport.',
    },
    {
      id: 'accessibility',
      title: 'Accessible technology and human-computer interaction',
      description:
        'How interfaces and AI can be designed with people with disabilities from the start, building on my work with text-to-speech and student inclusion.',
    },
    {
      id: 'machine-learning',
      title: 'Machine learning and computer vision',
      description: 'The foundations I studied at university and continue to build on for the applied work above.',
    },
  ],
  explorations: [
    {
      id: 'hate-speech',
      title: 'Amharic Hate Speech Detection',
      description: 'Classifying Amharic text with multilingual language models.',
      projectSlug: 'amharic-hate-speech-detection',
    },
    {
      id: 'sentiment',
      title: 'Amharic Sentiment Analysis',
      description: 'Recognizing opinion and tone in Amharic text.',
    },
    {
      id: 'its',
      title: 'Intelligent Transportation Systems',
      description: 'Software for road traffic administration and citizen services.',
      projectSlug: 'road-traffic-control-system',
    },
  ],
};
