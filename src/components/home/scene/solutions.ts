/** The six solutions the person on the homepage picks from. Each links to its marketplace category. */
export const SCENE_SOLUTIONS = [
  { slug: "ai-security", name: "AI Security", text: "Protect AI models, apps and data.", picture: "shield.jpg" },
  { slug: "cloud-security", name: "Cloud Security", text: "Secure cloud platforms and workloads.", picture: "cloud.jpg" },
  { slug: "identity-access-management", name: "Identity & Access", text: "Control who can reach what.", picture: "key.jpg" },
  { slug: "data-protection", name: "Data Protection", text: "Keep critical data safe and recoverable.", picture: "disks.jpg" },
  { slug: "endpoint-security", name: "Endpoint Security", text: "Defend laptops, phones and servers.", picture: "laptop.jpg" },
  { slug: "enterprise-ai", name: "Enterprise AI", text: "Put AI to work across the business.", picture: "chip.jpg" },
] as const;
