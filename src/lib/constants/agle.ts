import type { SubjectRow, ExamBoardRow } from "@/types/database";

export const PRC_DISCLAIMER =
  "Independent practice simulator. Not affiliated with, endorsed by, or connected to the Professional Regulation Commission (PRC). Results are for practice purposes only.";

export const AGLE_BOARD_FALLBACK: Omit<
  ExamBoardRow,
  "id" | "created_at" | "updated_at"
> = {
  code: "AGLE",
  name: "Licensure Examination for Agriculturists",
  short_name: "AgLE / LEA",
  legal_basis: "RA 12215 (Philippine Agriculturists Act)",
  description:
    "Three-day, six-subject licensure examination simulation covering Crop Science, Animal Science, Soil Science, Crop Protection, Agricultural Economics & Agribusiness, and Agricultural Extension & Communication.",
  passing_gwa: 75.0,
  min_subject_floor: 50.0,
  total_days: 3,
  blocks_per_day: 2,
  toolkit_config: {
    scientific_calculator: true,
    scratchpad: true,
    periodic_table: false,
  },
  is_active: true,
};

export const AGLE_SUBJECTS_FALLBACK: Array<
  Omit<SubjectRow, "id" | "board_id" | "created_at" | "updated_at">
> = [
  {
    code: "CROP_SCI",
    name: "Crop Science",
    description:
      "Physiology, genetics and breeding, propagation, cropping systems, and sustainable crop production practices.",
    exam_day: 1,
    session_block: "AM",
    display_order: 1,
    item_count: 100,
    weight_percentage: 16.67,
    duration_minutes: 210,
    is_active: true,
  },
  {
    code: "ANIM_SCI",
    name: "Animal Science",
    description:
      "Animal nutrition, physiology, genetics and selection, livestock and poultry production, and herd health management.",
    exam_day: 1,
    session_block: "PM",
    display_order: 2,
    item_count: 100,
    weight_percentage: 16.67,
    duration_minutes: 210,
    is_active: true,
  },
  {
    code: "SOIL_SCI",
    name: "Soil Science",
    description:
      "Soil genesis and classification, physical and chemical properties, soil fertility, nutrient management, and conservation.",
    exam_day: 2,
    session_block: "AM",
    display_order: 3,
    item_count: 100,
    weight_percentage: 16.67,
    duration_minutes: 210,
    is_active: true,
  },
  {
    code: "CROP_PROT",
    name: "Crop Protection",
    description:
      "Entomology, plant pathology, weed science, vertebrate pests, and integrated pest management (IPM) strategies.",
    exam_day: 2,
    session_block: "PM",
    display_order: 4,
    item_count: 100,
    weight_percentage: 16.67,
    duration_minutes: 210,
    is_active: true,
  },
  {
    code: "AGRI_ECON",
    name: "Agricultural Economics, Agribusiness & Agri-entrepreneurship",
    description:
      "Production economics, agricultural marketing and prices, farm management, credit, policy, and agri-enterprise planning.",
    exam_day: 3,
    session_block: "AM",
    display_order: 5,
    item_count: 100,
    weight_percentage: 16.67,
    duration_minutes: 210,
    is_active: true,
  },
  {
    code: "AGRI_EXT",
    name: "Agricultural Extension and Communication",
    description:
      "Extension philosophies and delivery systems, technology diffusion and adoption, rural sociology, and communication methods.",
    exam_day: 3,
    session_block: "PM",
    display_order: 6,
    item_count: 100,
    weight_percentage: 16.67,
    duration_minutes: 210,
    is_active: true,
  },
];

export function formatMinutesAsHours(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h 00m`;
}
