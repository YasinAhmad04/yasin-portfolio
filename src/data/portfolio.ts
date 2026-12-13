export type NodeId = 'diu' | 'yasin' | 'research' | 'stack' | 'projects' | 'connect';

export type NodeGeometryStyle =
  | 'central-mist'
  | 'cobalt-anchor'
  | 'delicate-rings'
  | 'compact-halo';

export interface SatelliteSubStar {
  label?: string;
  offset: [number, number, number];
}

export interface ConstellationNodeData {
  id: NodeId;
  label: string;
  shortTag: string;
  subtitle: string;
  position: [number, number, number];
  labelOffset: [number, number, number];
  labelAlign?: 'left' | 'right';
  geometryStyle: NodeGeometryStyle;
  satellites: SatelliteSubStar[];
  starTint: string;
  coreScale: number;
  chimeIndex: number;
  summary: string;
  highlights: {
    title: string;
    detail: string;
    meta?: string;
  }[];
}

export interface OrbitalEdge {
  from: NodeId;
  to: NodeId;
  arcLift: [number, number, number];
  dotCount: number;
  speed: number;
  isCobaltArc?: boolean;
  opacity?: number;
}

export interface IntroCaptionCue {
  id: string;
  startTime: number;
  endTime: number;
  chapterTitle: string;
  text: string;
  targetNode: NodeId | null;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface SkillCardData {
  name: string;
  category: string;
  tag: string;
  description: string;
  capabilities: string[];
}

export interface ProjectCardData {
  title: string;
  domain: string;
  stack: string[];
  summary: string;
  architectureNote: string;
  href: string;
}

export const PERSONA = {
  name: 'Yasin Ahmad Abdullah',
  shortName: 'Yasin',
  monogram: 'YAA',
  role: 'AI/ML & Machine Learning Research · CSE Undergraduate',
  university: 'Daffodil International University (DIU)',
  universityShort: 'DIU · Dhaka, Bangladesh',
  program: 'B.Sc. in Computer Science and Engineering (CSE)',
  focus: 'Artificial Intelligence, Deep Learning & Machine Learning Research',
  photo: '/profile.jpeg',
  github: 'https://github.com/YasinAhmad04',
  githubHandle: '@YasinAhmad04',
  linkedin: 'https://www.linkedin.com/in/yasin-ahmad-51b883284/',
  linkedinHandle: 'yasin-ahmad-51b883284',
  bio: 'Undergraduate Computer Science and Engineering researcher at Daffodil International University exploring deep neural architectures, representation learning, and high-efficiency computational foundations from C/C++ up to PyTorch.',
  philosophy:
    'Rigorous machine learning sits at the intersection of mathematical clarity and systems discipline — understanding both the gradient flow of a neural architecture and the memory layout executing underneath.',
};

// Balanced, organic asymmetric 3D constellation cluster centered around Yasin Ahmad Abdullah
export const CONSTELLATION_NODES: ConstellationNodeData[] = [
  {
    id: 'yasin',
    label: 'Yasin Ahmad Abdullah',
    shortTag: 'IDENTITY',
    subtitle: 'CSE Undergraduate & AI/ML Research Explorer',
    position: [-0.25, 0.15, 0.45],
    labelOffset: [0.5, 0, 0],
    labelAlign: 'right',
    geometryStyle: 'central-mist',
    satellites: [
      { label: 'First Principles', offset: [-0.82, 0.56, 0.3] },
      { label: 'Systems → ML', offset: [0.54, -0.78, -0.28] },
      { offset: [-0.88, -0.38, -0.24] },
      { offset: [0.72, 0.54, -0.32] },
      { offset: [-0.14, 0.86, 0.26] },
    ],
    starTint: '#ffffff',
    coreScale: 1.28,
    chimeIndex: 1,
    summary:
      'Undergraduate student in Computer Science and Engineering at Daffodil International University (DIU), dedicated to Artificial Intelligence, Machine Learning systems, and empirical ML research.',
    highlights: [
      {
        title: 'First-Principles Engineering',
        detail:
          'Bridging systems-level mental models in C and C++ with modern tensor computation and neural architecture design in Python and PyTorch.',
        meta: 'Systems → Neural',
      },
      {
        title: 'Research Mindset',
        detail:
          'Focused on reproducible experimentation, clean ablation methodology, and readable research codebases.',
        meta: 'AI / ML Research',
      },
    ],
  },
  {
    id: 'connect',
    label: 'Connect',
    shortTag: 'DIALOGUE',
    subtitle: 'Research Collaboration, Open Source & Academic Exchange',
    position: [-4.45, -2.05, 1.35],
    labelOffset: [0.46, 0, 0],
    labelAlign: 'right',
    geometryStyle: 'cobalt-anchor',
    satellites: [
      { label: 'GitHub', offset: [-0.74, -0.54, 0.28] },
      { label: 'LinkedIn', offset: [0.78, 0.5, -0.26] },
      { offset: [0.58, -0.68, -0.24] },
      { offset: [-0.56, 0.62, 0.26] },
    ],
    starTint: '#5b8cff',
    coreScale: 1.12,
    chimeIndex: 5,
    summary:
      'Open to undergraduate ML research collaborations, study groups, open-source PyTorch engineering, and academic mentorship conversations.',
    highlights: [
      {
        title: 'GitHub — Source & Experiments',
        detail: 'Browse code repositories, C/C++ foundations, and ongoing AI/ML implementations.',
        meta: 'github.com/YasinAhmad04',
      },
      {
        title: 'LinkedIn — Academic & Professional Network',
        detail: 'Connect directly for research discussions, internships, and collaborative projects.',
        meta: 'in/yasin-ahmad-51b883284',
      },
    ],
  },
  {
    id: 'diu',
    label: 'DIU · CSE',
    shortTag: 'ACADEMIC FOUNDATION',
    subtitle: 'Daffodil International University · B.Sc. in Computer Science & Engineering',
    position: [-3.35, 1.75, -0.65],
    labelOffset: [0.62, 0, 0],
    labelAlign: 'right',
    geometryStyle: 'delicate-rings',
    satellites: [
      { label: 'B.Sc. CSE', offset: [-0.82, 0.44, 0.26] },
      { label: 'Linear Algebra', offset: [-0.58, -0.68, -0.32] },
      { label: 'Discrete Math', offset: [0.64, -0.66, 0.24] },
      { offset: [-0.96, -0.14, -0.24] },
      { offset: [0.34, 0.74, -0.36] },
    ],
    starTint: '#dbe7ff',
    coreScale: 1.04,
    chimeIndex: 0,
    summary:
      'Pursuing an undergraduate degree in Computer Science and Engineering (CSE) at Daffodil International University (DIU), building a rigorous foundation in algorithms, discrete mathematics, linear algebra, and machine intelligence.',
    highlights: [
      {
        title: 'B.Sc. in Computer Science & Engineering',
        detail:
          'Core academic training across data structures, algorithms, operating systems, probability, linear algebra, and artificial intelligence.',
        meta: 'DIU · CSE',
      },
      {
        title: 'Mathematical & Algorithmic Grounding',
        detail:
          'Treating calculus, matrix theory, and computational complexity as essential instruments for modern ML research.',
        meta: 'Theory → Code',
      },
      {
        title: 'Collaborative Academic Inquiry',
        detail:
          'Engaging in peer research study groups, problem solving, and reproducible deep learning experimentation.',
        meta: 'Dhaka, BD',
      },
    ],
  },
  {
    id: 'research',
    label: 'AI / ML & Research',
    shortTag: 'SCIENTIFIC INQUIRY',
    subtitle: 'Deep Learning, Representation Learning & Empirical ML',
    position: [1.45, 2.15, -0.95],
    labelOffset: [0.66, 0, 0],
    labelAlign: 'right',
    geometryStyle: 'delicate-rings',
    satellites: [
      { label: 'ML Research', offset: [-0.84, 0.64, 0.34] },
      { label: 'Algorithms', offset: [-0.76, -0.58, -0.3] },
      { label: 'Mathematics', offset: [0.8, -0.66, 0.26] },
      { offset: [0.68, 0.7, -0.36] },
      { offset: [0.06, 0.94, 0.28] },
      { offset: [-0.96, 0.06, -0.22] },
    ],
    starTint: '#eef4ff',
    coreScale: 1.14,
    chimeIndex: 2,
    summary:
      'Investigating how neural networks form structured internal representations, generalize under constraints, and train reliably across vision and sequence domains.',
    highlights: [
      {
        title: 'Deep Neural Architectures',
        detail:
          'Studying attention mechanisms, residual inductive biases, normalization dynamics, and gradient stability in deep networks.',
        meta: 'Architecture Design',
      },
      {
        title: 'Representation & Feature Learning',
        detail:
          'Exploring latent geometry, embedding spaces, and self-supervised / supervised feature extraction pipelines in PyTorch.',
        meta: 'Latent Structure',
      },
      {
        title: 'Empirical Rigor & Diagnostics',
        detail:
          'Tracking loss landscapes, convergence behavior, regularization effects, and compute-aware model scaling.',
        meta: 'Experimentation',
      },
    ],
  },
  {
    id: 'stack',
    label: 'Core Stack',
    shortTag: 'CORE STACK',
    subtitle: 'C · C++ · Python · PyTorch — Systems Precision to Neural Compute',
    position: [4.15, 0.35, -1.35],
    labelOffset: [0.42, 0, 0],
    labelAlign: 'right',
    geometryStyle: 'compact-halo',
    satellites: [
      { label: 'C', offset: [-0.74, 0.62, 0.34] },
      { label: 'C++', offset: [-0.66, -0.66, -0.28] },
      { label: 'Python', offset: [0.76, 0.62, -0.3] },
      { label: 'PyTorch', offset: [0.86, -0.46, 0.32] },
      { offset: [0.1, 0.9, 0.24] },
    ],
    starTint: '#eef4ff',
    coreScale: 1.08,
    chimeIndex: 3,
    summary:
      'A focused, high-leverage technical stack spanning deterministic systems languages and modern deep learning research frameworks.',
    highlights: [
      {
        title: 'C & C++ — Systems & Algorithmic Core',
        detail:
          'Explicit memory management, pointers, cache-conscious data structures, STL algorithms, and computational complexity discipline.',
        meta: 'C · C++',
      },
      {
        title: 'Python — Scientific & Data Workflows',
        detail:
          'Vectorized numerical pipelines, clean dataset preprocessing, analytical tooling, and rapid research iteration.',
        meta: 'Python',
      },
      {
        title: 'PyTorch — Neural Computation',
        detail:
          'Custom nn.Module architectures, autograd tensor mechanics, custom loss functions, mixed-precision training loops, and evaluation harnesses.',
        meta: 'PyTorch',
      },
    ],
  },
  {
    id: 'projects',
    label: 'Projects',
    shortTag: 'ARTIFACTS',
    subtitle: 'Neural Implementations, Research Code & Algorithmic Builds',
    position: [2.35, -1.85, 0.75],
    labelOffset: [0.42, 0, 0],
    labelAlign: 'right',
    geometryStyle: 'compact-halo',
    satellites: [
      { label: 'Neural Labs', offset: [-0.78, 0.58, 0.3] },
      { label: 'Autograd', offset: [0.72, 0.68, -0.34] },
      { label: 'C/C++ Core', offset: [0.68, -0.62, 0.28] },
      { offset: [-0.64, -0.54, -0.3] },
      { offset: [0.08, 0.9, 0.22] },
    ],
    starTint: '#f2f6ff',
    coreScale: 1.06,
    chimeIndex: 4,
    summary:
      'Hands-on explorations translating machine learning papers, neural building blocks, and foundational algorithms into clean, inspectable source code.',
    highlights: [
      {
        title: 'PyTorch Neural Architecture Labs',
        detail:
          'Modular implementations of modern convolutional, attention, and representation-learning pipelines with structured training and diagnostic hooks.',
        meta: 'Python · PyTorch',
      },
      {
        title: 'From-Scratch ML & Numerical Primitives',
        detail:
          'Building core optimization, matrix operations, backpropagation mechanics, and classical ML estimators without black-box shortcuts.',
        meta: 'Python · C++',
      },
      {
        title: 'Algorithmic & Systems Foundations',
        detail:
          'Graph algorithms, dynamic programming, memory-efficient data structures, and systems problem-solving implemented in C and C++.',
        meta: 'C · C++',
      },
    ],
  },
];

// Graceful curved filaments connecting the organic asymmetric cluster
export const ORBITAL_EDGES: OrbitalEdge[] = [
  {
    from: 'connect',
    to: 'yasin',
    arcLift: [-0.35, -0.75, 0.85],
    dotCount: 12,
    speed: 0.075,
    isCobaltArc: true,
  },
  {
    from: 'yasin',
    to: 'diu',
    arcLift: [-0.45, 0.55, 0.25],
    dotCount: 6,
    speed: 0.048,
  },
  {
    from: 'yasin',
    to: 'research',
    arcLift: [-0.25, 0.65, -0.2],
    dotCount: 6,
    speed: 0.052,
  },
  {
    from: 'yasin',
    to: 'stack',
    arcLift: [0.35, 0.45, -0.35],
    dotCount: 7,
    speed: 0.05,
  },
  {
    from: 'yasin',
    to: 'projects',
    arcLift: [0.35, -0.45, 0.45],
    dotCount: 6,
    speed: 0.054,
  },
  {
    from: 'diu',
    to: 'research',
    arcLift: [-0.25, 0.78, -0.45],
    dotCount: 6,
    speed: 0.038,
    opacity: 0.11,
  },
  {
    from: 'research',
    to: 'stack',
    arcLift: [0.45, 0.52, -0.4],
    dotCount: 6,
    speed: 0.042,
    opacity: 0.11,
  },
  {
    from: 'stack',
    to: 'projects',
    arcLift: [0.55, -0.35, -0.15],
    dotCount: 5,
    speed: 0.044,
    opacity: 0.11,
  },
  {
    from: 'connect',
    to: 'diu',
    arcLift: [-0.85, 0.15, 0.35],
    dotCount: 5,
    speed: 0.036,
    opacity: 0.085,
  },
];

// Exact 60.53s duration & sentence boundaries matched directly to 192kbps peaceful public/intro-voice.mp3 (en-US-AndrewMultilingualNeural, -5%, -2Hz)
export const INTRO_TOTAL_DURATION = 60.53;

export const INTRO_CAPTIONS: IntroCaptionCue[] = [
  {
    id: 'cue-0',
    startTime: 0,
    endTime: 5.01,
    chapterTitle: 'PROLOGUE',
    text: 'Every intelligent system begins as a quiet question in the dark.',
    targetNode: null,
    cameraPosition: [0.0, 0.2, 15.8],
    cameraTarget: [0.0, 0.05, 0.0],
  },
  {
    id: 'cue-1a',
    startTime: 5.01,
    endTime: 12.82,
    chapterTitle: 'YASIN AHMAD ABDULLAH',
    text: 'I’m Yasin Ahmad Abdullah — studying Computer Science and Engineering at Daffodil International University.',
    targetNode: 'yasin',
    cameraPosition: [0.1, 0.35, 5.15],
    cameraTarget: [-0.25, 0.15, 0.45],
  },
  {
    id: 'cue-1b',
    startTime: 12.82,
    endTime: 17.89,
    chapterTitle: 'DIU · CSE',
    text: 'Drawn to the mathematics beneath perception, memory, and machine reasoning.',
    targetNode: 'diu',
    cameraPosition: [-2.95, 1.95, 4.05],
    cameraTarget: [-3.35, 1.75, -0.65],
  },
  {
    id: 'cue-2a',
    startTime: 17.89,
    endTime: 22.45,
    chapterTitle: 'AI / ML & RESEARCH',
    text: 'My work lives in Artificial Intelligence and Machine Learning research —',
    targetNode: 'research',
    cameraPosition: [1.8, 2.35, 3.85],
    cameraTarget: [1.45, 2.15, -0.95],
  },
  {
    id: 'cue-2b',
    startTime: 22.45,
    endTime: 27.11,
    chapterTitle: 'EMPIRICAL INQUIRY',
    text: 'where theory becomes experiments, and raw tensors learn structure from noise.',
    targetNode: 'research',
    cameraPosition: [1.05, 2.25, 4.05],
    cameraTarget: [1.45, 2.15, -0.95],
  },
  {
    id: 'cue-3a',
    startTime: 27.11,
    endTime: 33.65,
    chapterTitle: 'CORE STACK',
    text: 'From low-level discipline in C and C++ to rapid neural architectures in Python and PyTorch,',
    targetNode: 'stack',
    cameraPosition: [3.85, 0.58, 3.35],
    cameraTarget: [4.15, 0.35, -1.35],
  },
  {
    id: 'cue-3b',
    startTime: 33.65,
    endTime: 39.54,
    chapterTitle: 'SYSTEMS TO TENSORS',
    text: 'I care as much about how computation executes as what a model predicts.',
    targetNode: 'stack',
    cameraPosition: [4.45, 0.48, 3.55],
    cameraTarget: [4.15, 0.35, -1.35],
  },
  {
    id: 'cue-4a',
    startTime: 39.54,
    endTime: 45.25,
    chapterTitle: 'PROJECTS',
    text: 'Each project in this constellation explores an idea tested from first principles —',
    targetNode: 'projects',
    cameraPosition: [2.05, -1.6, 5.35],
    cameraTarget: [2.35, -1.85, 0.75],
  },
  {
    id: 'cue-4b',
    startTime: 45.25,
    endTime: 50.66,
    chapterTitle: 'APPLIED RESEARCH',
    text: 'neural training pipelines, representation learning, and algorithmic systems.',
    targetNode: 'projects',
    cameraPosition: [2.65, -1.7, 5.55],
    cameraTarget: [2.35, -1.85, 0.75],
  },
  {
    id: 'cue-5a',
    startTime: 50.66,
    endTime: 54.96,
    chapterTitle: 'CONNECT',
    text: 'Research grows sharper when shared across curious minds.',
    targetNode: 'connect',
    cameraPosition: [-4.05, -1.8, 5.95],
    cameraTarget: [-4.45, -2.05, 1.35],
  },
  {
    id: 'cue-5b',
    startTime: 54.96,
    endTime: 60.53,
    chapterTitle: 'CONSTELLATION',
    text: 'Explore the constellation freely — click any star to step closer.',
    targetNode: null,
    cameraPosition: [0.0, 0.12, 14.6],
    cameraTarget: [0.0, 0.05, 0.0],
  },
];

export const CORE_SKILLS: SkillCardData[] = [
  {
    name: 'PyTorch',
    category: 'Deep Learning & Research',
    tag: 'PRIMARY FRAMEWORK',
    description:
      'Designing custom nn.Module architectures, autograd experimentation, dataset/dataloader pipelines, and reproducible training & evaluation loops.',
    capabilities: ['Custom Architectures', 'Autograd & Tensors', 'Representation Learning', 'Model Diagnostics'],
  },
  {
    name: 'Python',
    category: 'Scientific Computing & ML',
    tag: 'RESEARCH LANGUAGE',
    description:
      'Vectorized numerical workflows, experimental data preprocessing, statistical evaluation, and clean modular research tooling.',
    capabilities: ['Vectorized Compute', 'Data Pipelines', 'Experiment Tracking', 'Rapid Prototyping'],
  },
  {
    name: 'C++',
    category: 'High-Performance Algorithms',
    tag: 'PERFORMANCE & STL',
    description:
      'Algorithmic efficiency, modern STL abstractions, graph & dynamic programming foundations, and performance-aware software engineering.',
    capabilities: ['Algorithmic Design', 'STL & Templates', 'Time/Space Complexity', 'Compute Efficiency'],
  },
  {
    name: 'C',
    category: 'Systems & Memory Foundations',
    tag: 'LOW-LEVEL CORE',
    description:
      'Direct memory layout intuition, pointer arithmetic, stack vs. heap discipline, and deterministic execution close to hardware.',
    capabilities: ['Memory Architecture', 'Pointers & Buffers', 'Data Structures', 'Systems Intuition'],
  },
];

export const FEATURED_PROJECTS: ProjectCardData[] = [
  {
    title: 'PyTorch Deep Representation & Vision Experiments',
    domain: 'Deep Learning · Computer Vision',
    stack: ['Python', 'PyTorch'],
    summary:
      'Modular PyTorch experimentation suite studying convolutional and attention-based feature extractors, custom training loops, learning-rate schedules, and generalization diagnostics.',
    architectureNote: 'Clean separation between model blocks, loss objectives, and reproducible evaluation metrics.',
    href: 'https://github.com/YasinAhmad04',
  },
  {
    title: 'Neural & Autograd Primitives From First Principles',
    domain: 'ML Research Foundations',
    stack: ['Python', 'PyTorch', 'C++'],
    summary:
      'Ground-up implementations of gradient computation, forward/backward passes, optimization dynamics (SGD, Momentum, AdamW), and regularization ablations.',
    architectureNote: 'Built to verify the exact mathematics behind modern deep learning frameworks.',
    href: 'https://github.com/YasinAhmad04',
  },
  {
    title: 'High-Efficiency Data Structures & Algorithmic Core',
    domain: 'Systems & CS Fundamentals · DIU CSE',
    stack: ['C', 'C++'],
    summary:
      'Collection of memory-conscious data structures, graph search algorithms, dynamic programming solutions, and numerical routines engineered with strict complexity bounds.',
    architectureNote: 'Zero-overhead abstractions with explicit control over memory allocation and cache locality.',
    href: 'https://github.com/YasinAhmad04',
  },
];

export const RESEARCH_PILLARS = [
  {
    code: 'R·01',
    title: 'Neural Architecture & Inductive Bias',
    description:
      'Understanding why specific structural priors — residual pathways, attention heads, and normalization — shape optimization and generalization.',
  },
  {
    code: 'R·02',
    title: 'Representation Learning',
    description:
      'Examining how high-dimensional raw inputs compress into meaningful geometric manifolds inside hidden layers.',
  },
  {
    code: 'R·03',
    title: 'Compute-Conscious Machine Learning',
    description:
      'Applying C/C++ algorithmic and memory intuition to write leaner, faster, and better-structured PyTorch training code.',
  },
];
