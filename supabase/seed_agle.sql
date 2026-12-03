-- =============================================================================
-- Tasa — Board Exam Simulator
-- Flagship Seed: Licensure Examination for Agriculturists (AgLE / LEA)
-- Legal Basis: Republic Act No. 12215 (Philippine Agriculturists Act)
-- Idempotent seed script — safe to re-run without duplicating records.
-- =============================================================================

do $$
declare
  v_board_id uuid;
  v_crop_sci_id uuid;
  v_anim_sci_id uuid;
  v_soil_sci_id uuid;
  v_crop_prot_id uuid;
  v_agri_econ_id uuid;
  v_agri_ext_id uuid;
begin
  -- 1. Seed Flagship Exam Board: AgLE / LEA (RA 12215) -----------------------
  insert into public.exam_boards (
    code,
    name,
    short_name,
    legal_basis,
    description,
    passing_gwa,
    min_subject_floor,
    total_days,
    blocks_per_day,
    toolkit_config,
    is_active
  )
  values (
    'AGLE',
    'Licensure Examination for Agriculturists',
    'AgLE / LEA',
    'RA 12215 (Philippine Agriculturists Act)',
    'Three-day, six-subject licensure examination simulation covering Crop Science, Animal Science, Soil Science, Crop Protection, Agricultural Economics & Agribusiness, and Agricultural Extension & Communication.',
    75.00,
    50.00,
    3,
    2,
    '{"scientific_calculator": true, "scratchpad": true, "periodic_table": false}'::jsonb,
    true
  )
  on conflict (code) do update
  set
    name = excluded.name,
    short_name = excluded.short_name,
    legal_basis = excluded.legal_basis,
    description = excluded.description,
    passing_gwa = excluded.passing_gwa,
    min_subject_floor = excluded.min_subject_floor,
    total_days = excluded.total_days,
    blocks_per_day = excluded.blocks_per_day,
    toolkit_config = excluded.toolkit_config,
    is_active = excluded.is_active
  returning id into v_board_id;

  -- Backfill active_board_id for existing profiles without a board selected
  update public.profiles
  set active_board_id = v_board_id
  where active_board_id is null;

  -- 2. Seed All 6 AgLE Subjects (100 items, 16.67% weight, 210 mins each) ---
  insert into public.subjects (
    board_id, code, name, description, exam_day, session_block,
    display_order, item_count, weight_percentage, duration_minutes, is_active
  )
  values (
    v_board_id,
    'CROP_SCI',
    'Crop Science',
    'Physiology, genetics and breeding, propagation, cropping systems, and sustainable crop production practices.',
    1, 'AM', 1, 100, 16.67, 210, true
  )
  on conflict (board_id, code) do update
  set
    name = excluded.name,
    description = excluded.description,
    exam_day = excluded.exam_day,
    session_block = excluded.session_block,
    display_order = excluded.display_order,
    item_count = excluded.item_count,
    weight_percentage = excluded.weight_percentage,
    duration_minutes = excluded.duration_minutes,
    is_active = excluded.is_active
  returning id into v_crop_sci_id;

  insert into public.subjects (
    board_id, code, name, description, exam_day, session_block,
    display_order, item_count, weight_percentage, duration_minutes, is_active
  )
  values (
    v_board_id,
    'ANIM_SCI',
    'Animal Science',
    'Animal nutrition, physiology, genetics and selection, livestock and poultry production, and herd health management.',
    1, 'PM', 2, 100, 16.67, 210, true
  )
  on conflict (board_id, code) do update
  set
    name = excluded.name,
    description = excluded.description,
    exam_day = excluded.exam_day,
    session_block = excluded.session_block,
    display_order = excluded.display_order,
    item_count = excluded.item_count,
    weight_percentage = excluded.weight_percentage,
    duration_minutes = excluded.duration_minutes,
    is_active = excluded.is_active
  returning id into v_anim_sci_id;

  insert into public.subjects (
    board_id, code, name, description, exam_day, session_block,
    display_order, item_count, weight_percentage, duration_minutes, is_active
  )
  values (
    v_board_id,
    'SOIL_SCI',
    'Soil Science',
    'Soil genesis and classification, physical and chemical properties, soil fertility, nutrient management, and conservation.',
    2, 'AM', 3, 100, 16.67, 210, true
  )
  on conflict (board_id, code) do update
  set
    name = excluded.name,
    description = excluded.description,
    exam_day = excluded.exam_day,
    session_block = excluded.session_block,
    display_order = excluded.display_order,
    item_count = excluded.item_count,
    weight_percentage = excluded.weight_percentage,
    duration_minutes = excluded.duration_minutes,
    is_active = excluded.is_active
  returning id into v_soil_sci_id;

  insert into public.subjects (
    board_id, code, name, description, exam_day, session_block,
    display_order, item_count, weight_percentage, duration_minutes, is_active
  )
  values (
    v_board_id,
    'CROP_PROT',
    'Crop Protection',
    'Entomology, plant pathology, weed science, vertebrate pests, and integrated pest management (IPM) strategies.',
    2, 'PM', 4, 100, 16.67, 210, true
  )
  on conflict (board_id, code) do update
  set
    name = excluded.name,
    description = excluded.description,
    exam_day = excluded.exam_day,
    session_block = excluded.session_block,
    display_order = excluded.display_order,
    item_count = excluded.item_count,
    weight_percentage = excluded.weight_percentage,
    duration_minutes = excluded.duration_minutes,
    is_active = excluded.is_active
  returning id into v_crop_prot_id;

  insert into public.subjects (
    board_id, code, name, description, exam_day, session_block,
    display_order, item_count, weight_percentage, duration_minutes, is_active
  )
  values (
    v_board_id,
    'AGRI_ECON',
    'Agricultural Economics, Agribusiness & Agri-entrepreneurship',
    'Production economics, agricultural marketing and prices, farm management, credit, policy, and agri-enterprise planning.',
    3, 'AM', 5, 100, 16.67, 210, true
  )
  on conflict (board_id, code) do update
  set
    name = excluded.name,
    description = excluded.description,
    exam_day = excluded.exam_day,
    session_block = excluded.session_block,
    display_order = excluded.display_order,
    item_count = excluded.item_count,
    weight_percentage = excluded.weight_percentage,
    duration_minutes = excluded.duration_minutes,
    is_active = excluded.is_active
  returning id into v_agri_econ_id;

  insert into public.subjects (
    board_id, code, name, description, exam_day, session_block,
    display_order, item_count, weight_percentage, duration_minutes, is_active
  )
  values (
    v_board_id,
    'AGRI_EXT',
    'Agricultural Extension and Communication',
    'Extension philosophies and delivery systems, technology diffusion and adoption, rural sociology, and communication methods.',
    3, 'PM', 6, 100, 16.67, 210, true
  )
  on conflict (board_id, code) do update
  set
    name = excluded.name,
    description = excluded.description,
    exam_day = excluded.exam_day,
    session_block = excluded.session_block,
    display_order = excluded.display_order,
    item_count = excluded.item_count,
    weight_percentage = excluded.weight_percentage,
    duration_minutes = excluded.duration_minutes,
    is_active = excluded.is_active
  returning id into v_agri_ext_id;

  -- 3. Seed 12 Original TOS-Aligned Sample AgLE Questions (2 per Subject) ----

  -- Crop Science (1)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000101',
    v_crop_sci_id,
    'public_bank',
    'Which photosynthetic pathway enables sugarcane and maize to minimize photorespiration under high light intensity and elevated tropical temperatures?',
    'C3 Calvin cycle exclusively in mesophyll chloroplasts',
    'C4 dicarboxylic acid pathway with spatial separation in mesophyll and bundle sheath cells',
    'Crassulacean Acid Metabolism (CAM) with nocturnal stomatal closure',
    'Direct RuBisCO oxygenation in guard cell mitochondria',
    'B',
    'Maize (Zea mays) and sugarcane (Saccharum officinarum) utilize the C4 pathway. PEP carboxylase initially fixes CO2 into oxaloacetate in mesophyll cells, which is shuttled to bundle sheath cells to concentrate CO2 around RuBisCO, suppressing photorespiration in warm tropical climates.',
    'Crop Physiology & Photosynthesis',
    'medium',
    'published'
  )
  on conflict (id) do nothing;

  -- Crop Science (2)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000102',
    v_crop_sci_id,
    'public_bank',
    'When grafting a high-yielding mango cultivar onto a vigorous native rootstock, which tissue layer must be aligned between scion and rootstock to ensure vascular union?',
    'Outer periderm',
    'Pith parenchyma',
    'Vascular cambium',
    'Root cap meristem',
    'C',
    'Successful graft union requires intimate contact between the vascular cambium layers of both scion and rootstock. Cambial cells divide to form callus tissue that differentiates into new continuous xylem and phloem.',
    'Plant Propagation & Nursery Management',
    'easy',
    'published'
  )
  on conflict (id) do nothing;

  -- Animal Science (1)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000201',
    v_anim_sci_id,
    'public_bank',
    'In ruminant animals such as cattle and carabao, which compartment of the four-chambered stomach functions as the true enzymatic stomach analogous to the monogastric stomach?',
    'Rumen',
    'Reticulum',
    'Omasum',
    'Abomasum',
    'D',
    'The abomasum secretes hydrochloric acid and digestive enzymes (such as pepsin) to break down microbial protein and bypass nutrients, functioning similarly to the monogastric stomach. The rumen, reticulum, and omasum are pre-gastric fermentation and water-absorption chambers.',
    'Anatomy & Physiology of Farm Animals',
    'easy',
    'published'
  )
  on conflict (id) do nothing;

  -- Animal Science (2)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000202',
    v_anim_sci_id,
    'public_bank',
    'A commercial broiler flock consumes 3,600 kg of feed over a growing cycle and reaches a total liveweight gain of 2,250 kg. What is the flock''s Feed Conversion Ratio (FCR)?',
    '0.63',
    '1.60',
    '1.85',
    '2.25',
    'B',
    'Feed Conversion Ratio (FCR) is computed as Total Feed Consumed divided by Total Liveweight Gain: 3,600 kg / 2,250 kg = 1.60. Lower FCR values indicate higher feed efficiency.',
    'Animal Nutrition & Feed Efficiency',
    'medium',
    'published'
  )
  on conflict (id) do nothing;

  -- Soil Science (1)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000301',
    v_soil_sci_id,
    'public_bank',
    'An upland agricultural soil exhibits a pH of 4.6, aluminum toxicity symptoms, and poor phosphorus availability. Which soil amendment is primarily applied to neutralize exchangeable acidity and raise soil pH?',
    'Ammonium sulfate ((NH4)2SO4)',
    'Agricultural lime (CaCO3)',
    'Elemental sulfur (S)',
    'Potassium chloride (KCl)',
    'B',
    'Calcium carbonate (agricultural lime) dissolves in acid soil to supply Ca2+ that displaces exchangeable Al3+ and H+, while carbonate/bicarbonate ions neutralize acidity and raise pH toward the optimal 5.5–6.5 range for phosphorus availability.',
    'Soil Acidity & Liming',
    'easy',
    'published'
  )
  on conflict (id) do nothing;

  -- Soil Science (2)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000302',
    v_soil_sci_id,
    'public_bank',
    'A farmer needs to supply 90 kg of nitrogen (N) per hectare using urea (46-0-0) as the sole nitrogen source. Approximately how many 50-kg bags of urea are required for 1 hectare?',
    '2.0 bags',
    '3.9 bags',
    '4.6 bags',
    '5.4 bags',
    'B',
    'Total urea needed = 90 kg N / 0.46 = 195.65 kg of urea. Dividing by 50 kg per bag gives 195.65 / 50 = 3.91 bags (approximately 3.9 bags per hectare).',
    'Soil Fertility & Fertilizer Computation',
    'hard',
    'published'
  )
  on conflict (id) do nothing;

  -- Crop Protection (1)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000401',
    v_crop_prot_id,
    'public_bank',
    'In Integrated Pest Management (IPM), what does the Economic Threshold Level (ETL) represent for crop decision-making?',
    'The pest density at which the crop suffers complete total yield loss',
    'The pest density at which control measures must be applied to prevent reaching the Economic Injury Level',
    'The minimum pesticide dosage allowed by national residue standards',
    'The average seasonal population of natural enemies in an untreated field',
    'B',
    'The Economic Threshold Level (ETL) is the action point where pest density warrants intervention so that the population does not reach the Economic Injury Level (EIL), where economic damage equals or exceeds control cost.',
    'Integrated Pest Management Principles',
    'medium',
    'published'
  )
  on conflict (id) do nothing;

  -- Crop Protection (2)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000402',
    v_crop_prot_id,
    'public_bank',
    'Which insect vector transmits the Rice Tungro Virus (RTV), causing severe stunting and yellow-orange leaf discoloration in lowland rice?',
    'Brown planthopper (Nilaparvata lugens)',
    'Green leafhopper (Nephotettix virescens)',
    'Yellow stemborer (Scirpophaga incertulas)',
    'Rice black bug (Scotinophara coarctata)',
    'B',
    'Rice tungro disease (caused by Rice tungro bacilliform virus and Rice tungro spherical virus) is semi-persistently transmitted primarily by the green leafhopper (Nephotettix virescens). Brown planthopper transmits grassy stunt and ragged stunt.',
    'Plant Pathology & Insect Vectors',
    'medium',
    'published'
  )
  on conflict (id) do nothing;

  -- Agricultural Economics, Agribusiness & Agri-entrepreneurship (1)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000501',
    v_agri_econ_id,
    'public_bank',
    'According to the Law of Diminishing Marginal Returns in agricultural production, when successive units of a variable input (e.g., fertilizer) are added to fixed land and capital, what eventually occurs beyond Stage I?',
    'Total physical product immediately drops to zero',
    'Marginal physical product increases at an exponential rate indefinitely',
    'Marginal physical product of each additional input unit eventually declines',
    'Fixed costs convert into variable costs',
    'C',
    'Holding other inputs fixed, adding more units of a variable input initially increases marginal product, but beyond a certain point the marginal physical product declines (Stage II) and can eventually turn negative (Stage III).',
    'Production Economics',
    'easy',
    'published'
  )
  on conflict (id) do nothing;

  -- Agricultural Economics, Agribusiness & Agri-entrepreneurship (2)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000502',
    v_agri_econ_id,
    'public_bank',
    'A vegetable cooperative purchases cabbage at PHP 28.00/kg from farmgate and sells at wholesale for PHP 45.00/kg, incurring PHP 7.00/kg in sorting, packaging, and transport costs. What is the cooperative''s net marketing margin per kilogram?',
    'PHP 7.00/kg',
    'PHP 10.00/kg',
    'PHP 17.00/kg',
    'PHP 21.00/kg',
    'B',
    'Gross marketing margin = Selling price - Buying price = PHP 45.00 - PHP 28.00 = PHP 17.00/kg. Subtracting marketing costs of PHP 7.00/kg yields a net marketing margin (profit) of PHP 10.00/kg.',
    'Agricultural Marketing & Margins',
    'medium',
    'published'
  )
  on conflict (id) do nothing;

  -- Agricultural Extension and Communication (1)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000601',
    v_agri_ext_id,
    'public_bank',
    'In Everett Rogers'' Diffusion of Innovations model, which adopter category typically acts as opinion leaders within the local farming community and helps legitimize a new agricultural practice?',
    'Innovators',
    'Early Adopters',
    'Late Majority',
    'Laggards',
    'B',
    'Early Adopters are well integrated into the local social system and serve as respected opinion leaders. While Innovators introduce ideas from outside, peers look to Early Adopters before deciding to adopt.',
    'Diffusion & Adoption of Innovations',
    'medium',
    'published'
  )
  on conflict (id) do nothing;

  -- Agricultural Extension and Communication (2)
  insert into public.questions (
    id, subject_id, bank_scope, stem, choice_a, choice_b, choice_c, choice_d,
    correct_option, rationalization, tos_topic, difficulty, status
  )
  values (
    '11111111-1111-4111-8111-000000000602',
    v_agri_ext_id,
    'public_bank',
    'Which agricultural extension teaching method is best suited when an extension worker wants farmers to observe the actual step-by-step skill of inoculating legume seeds before trying it themselves?',
    'Mass media radio broadcast',
    'Method demonstration',
    'Result demonstration',
    'Farm bulletin leaflet',
    'B',
    'A method demonstration teaches farmers "how to do" a specific practice step-by-step in real time (e.g., seed inoculation, grafting, or calibration), whereas a result demonstration highlights "why" a practice works by comparing outcomes over a season.',
    'Extension Teaching Methods',
    'easy',
    'published'
  )
  on conflict (id) do nothing;
end $$;
