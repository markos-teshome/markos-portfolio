import type { ResearchContent } from '../types/content';

export const research: ResearchContent = {
  statement:
    "I'm interested in applying machine learning, natural language processing and intelligent systems to practical challenges in Ethiopia and beyond. My questions come from problems I have worked on: traffic systems that run on paper, learning tools that shut some students out, and language technology that does not understand Amharic.",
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
      title: 'Machine learning',
      description: 'The foundation under every other topic here. I studied it at university and continue to build on it.',
    },
    {
      id: 'computer-vision',
      title: 'Computer vision',
      description:
        'How software can read what a camera sees, for example to follow traffic at an intersection. I am still studying the foundations.',
    },
    {
      id: 'agriculture',
      title: 'Agricultural AI and crop yield forecasting',
      description:
        'How forecasts built from weather, soil and harvest records could help farmers plan. This is a future direction. I have not done research in it yet.',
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
