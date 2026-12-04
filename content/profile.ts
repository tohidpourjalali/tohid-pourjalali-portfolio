export const profile = {
  title: 'Mechanical Engineer | Robotics | AI | Intelligent Control',
  introduction:
    'Exploring intelligent engineering solutions through mechanics, robotics, artificial intelligence, and control systems.',
  tagline:
    'Engineering Intelligent Solutions at the Intersection of Mechanics, Robotics, and Artificial Intelligence.',
  about:
    'I am a Mechanical Engineer with an academic background in mechanical engineering and a strong interest in robotics, mechatronics, artificial intelligence, and intelligent control systems. My interests focus on exploring the connection between mechanical systems, control methodologies, and intelligent technologies.',
  perspective:
    'Mechanical systems provide the physical foundation. Control methodologies and intelligent technologies offer new ways to understand and guide their behavior. I am interested in how these disciplines can work together to approach engineering problems with both analytical rigor and a systems-level perspective.',
  interests: [
    'Mechanical Engineering',
    'Robotics & Mechatronics',
    'Artificial Intelligence',
    'Intelligent Control',
  ],
  topics: [
    'Machine Learning',
    'Neural Networks',
    'Computer Vision',
    'Control Systems',
  ],
};
export const skills = [
  {
    name: 'Engineering & Simulation',
    icon: 'engineering',
    caption: 'Understanding the physical system',
    items: [
      [
        'Mechanical Engineering',
        'Mechanical systems and engineering principles.',
      ],
      ['MATLAB', 'Numerical analysis and engineering computation.'],
      ['Simulink', 'Modeling and simulation of dynamic systems.'],
    ],
  },
  {
    name: 'Programming',
    icon: 'programming',
    caption: 'Translating ideas into logic',
    items: [
      ['Python', 'Scientific computing and programming.'],
      ['C++', 'General-purpose engineering programming.'],
    ],
  },
  {
    name: 'Control Systems',
    icon: 'control',
    caption: 'Connecting response and behavior',
    items: [
      ['Control Systems', 'System dynamics and feedback principles.'],
      ['Robust Control', 'Control methods that account for uncertainty.'],
      ['Fuzzy Control', 'Rule-based approaches to system control.'],
    ],
  },
  {
    name: 'Robotics & Artificial Intelligence',
    icon: 'robotics',
    caption: 'Exploring intelligent technologies',
    items: [
      ['Robotics', 'Mechanical systems, sensing, and control.'],
      ['ROS', 'Robot Operating System concepts and tools.'],
      ['ROS 2', 'Theoretical familiarity with ROS 2 concepts.'],
      ['Artificial Intelligence', 'Foundations and engineering applications.'],
    ],
  },
] as const;
