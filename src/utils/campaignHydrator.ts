import { SafetyCampaign } from "../types";
import { generateSceneArtworkSVG } from "./posterSvg";

export function cleanCampaignText(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed.toLowerCase() === "undefined" ||
    trimmed.toLowerCase() === "null" ||
    trimmed.toLowerCase() === "n/a"
  ) {
    return fallback;
  }
  return trimmed;
}

export function hydrateCampaign(rawCamp: SafetyCampaign): SafetyCampaign {
  const topic = cleanCampaignText(rawCamp.topic, "Critical Workplace Safety Protocol");
  const industry = cleanCampaignText(rawCamp.industry, "Industrial Operations");
  const audience = cleanCampaignText(rawCamp.audience, "Frontline Field Crew & Operators");
  const archetype = cleanCampaignText(rawCamp.archetype, "Cinematic");

  const defaultSlogan = "Precision in Every Step. Home Safe Every Shift.";
  const defaultEmotionalHook = `A single shortcut takes seconds; living with the consequence lasts a lifetime. Every control we verify protects everyone waiting at home for ${topic}.`;
  const defaultCoreRule = `Always conduct pre-task hazard assessments, verify physical controls and energy isolation at the source, and exercise Stop-Work Authority whenever unsafe conditions arise during ${topic}.`;

  const rawNarrative = rawCamp.narrative || ({} as SafetyCampaign["narrative"]);

  const emotionalHook = cleanCampaignText(
    rawCamp.emotionalHook || (rawCamp as any).emotional_hook || (rawNarrative as any).emotional_hook || rawNarrative.hook,
    defaultEmotionalHook
  );

  const coreRuleSummary = cleanCampaignText(
    rawCamp.coreRuleSummary ||
      (rawCamp as any).core_rule_summary ||
      (rawCamp as any).coreRule ||
      (rawCamp as any).core_rule ||
      rawNarrative.keyLesson ||
      rawNarrative.lessonTakeaway,
    defaultCoreRule
  );

  const slogan = cleanCampaignText(rawCamp.slogan, defaultSlogan);
  const campaignTitle = cleanCampaignText(
    rawCamp.campaignTitle || rawNarrative.title,
    `Operation Vigilance: ${topic.split(" ").slice(0, 5).join(" ")}`
  );

  const narrative = {
    title: cleanCampaignText(rawNarrative.title, campaignTitle),
    character: cleanCampaignText(rawNarrative.character, "Alex Rivera, Lead Field Technician"),
    setting: cleanCampaignText(rawNarrative.setting, `${industry} active operational work zone`),
    hook: cleanCampaignText(rawNarrative.hook, emotionalHook),
    initialSituation: cleanCampaignText(
      rawNarrative.initialSituation || rawNarrative.incitingIncident,
      `Standard operations are underway for ${topic} while crew members prepare equipment and pre-task checks.`
    ),
    conflictOrRisk: cleanCampaignText(
      rawNarrative.conflictOrRisk || rawNarrative.conflict,
      `A critical hazard threshold emerges where rushing or bypassing verification could expose the crew to severe risk.`
    ),
    criticalDecision: cleanCampaignText(
      rawNarrative.criticalDecision || rawNarrative.turningPoint,
      `The lead operator pauses work, invokes Stop-Work Authority, and refuses to proceed without physical verification.`
    ),
    consequence: cleanCampaignText(
      rawNarrative.consequence,
      `During the pause and direct inspection, an unseen unsafe condition is uncovered before any exposure or incident occurs.`
    ),
    interventionOrResolution: cleanCampaignText(
      rawNarrative.interventionOrResolution || rawNarrative.resolution,
      `Positive safety controls are applied and verified, restoring a safe zero-harm work environment for the entire shift.`
    ),
    keyLesson: cleanCampaignText(rawNarrative.keyLesson || rawNarrative.lessonTakeaway, coreRuleSummary),
    callToAction: cleanCampaignText(
      rawNarrative.callToAction,
      `Stop, inspect, and physically verify every control before starting work today.`
    ),
    incitingIncident: cleanCampaignText(
      rawNarrative.incitingIncident || rawNarrative.initialSituation,
      `Pre-task conditions shift unexpectedly as operational urgency climbs.`
    ),
    conflict: cleanCampaignText(
      rawNarrative.conflict || rawNarrative.conflictOrRisk,
      `Schedule pressure tests the crew's commitment to mandatory safety verification.`
    ),
    turningPoint: cleanCampaignText(
      rawNarrative.turningPoint || rawNarrative.criticalDecision,
      `Stop-Work Authority is exercised before crossing the hazard threshold.`
    ),
    resolution: cleanCampaignText(
      rawNarrative.resolution || rawNarrative.interventionOrResolution,
      `Physical safeguards are locked in and verified before operations resume.`
    ),
    lessonTakeaway: cleanCampaignText(
      rawNarrative.lessonTakeaway || rawNarrative.keyLesson,
      coreRuleSummary
    ),
  };

  const baseStoryboard =
    Array.isArray(rawCamp.storyboard) && rawCamp.storyboard.length > 0
      ? rawCamp.storyboard
      : [
          {
            sceneNumber: 1,
            caption: "Setup & Equipment Baseline",
            visualDescription: `Wide establishing shot of crew in full PPE preparing for ${topic}.`,
            dialogue: "Every shift starts with physical verification.",
            cameraAngle: "Cinematic Wide",
            prompt: `Establishing shot of industrial technician in certified high-vis PPE inspecting equipment at ${industry} site`,
          },
          {
            sceneNumber: 2,
            caption: "Hazard Threshold",
            visualDescription: `Close-up on the critical hazard decision point during ${topic}.`,
            dialogue: "Hold status. We verify before we proceed.",
            cameraAngle: "Medium Close-Up",
            prompt: `Close-up of operator pausing at critical safety decision point with warning indicator visible`,
          },
          {
            sceneNumber: 3,
            caption: "Corrective Control",
            visualDescription: `Certified physical safety control locked in and verified.`,
            dialogue: "Control verified. Safe to proceed.",
            cameraAngle: "Macro Detail",
            prompt: `Macro shot of certified safety control and lockout tag engaged cleanly in ${industry}`,
          },
        ];

  const updatedStoryboard = baseStoryboard.map((scene, idx) => {
    const num = scene.sceneNumber || idx + 1;
    const role: "setup" | "hazard" | "control" =
      num === 1 ? "setup" : num === 2 ? "hazard" : "control";
    const promptText = cleanCampaignText(
      scene.prompt || scene.visualDescription,
      `Scene ${num} safety visual for ${topic}`
    );
    const caption = cleanCampaignText(scene.caption, `Scene ${num}`);
    return {
      ...scene,
      sceneNumber: num,
      caption,
      visualDescription: cleanCampaignText(scene.visualDescription, promptText),
      dialogue: cleanCampaignText(scene.dialogue, ""),
      cameraAngle: cleanCampaignText(scene.cameraAngle, "Cinematic Wide"),
      prompt: promptText,
      imageUrl:
        scene.imageUrl ||
        generateSceneArtworkSVG(promptText, "16:9", num, caption, role),
    };
  });

  const s1Prompt = cleanCampaignText(
    rawCamp.visual_storyboard?.scene_1 || updatedStoryboard[0]?.prompt,
    `Pre-task baseline inspection for ${topic}`
  );
  const s2Prompt = cleanCampaignText(
    rawCamp.visual_storyboard?.scene_2 || updatedStoryboard[1]?.prompt,
    `Critical hazard recognition threshold for ${topic}`
  );
  const s3Prompt = cleanCampaignText(
    rawCamp.visual_storyboard?.scene_3 || updatedStoryboard[2]?.prompt,
    `Verified safety control and zero-energy confirmation for ${topic}`
  );

  const visual_storyboard: SafetyCampaign["visual_storyboard"] = {
    ...(rawCamp.visual_storyboard || {}),
    scene_1: s1Prompt,
    scene_2: s2Prompt,
    scene_3: s3Prompt,
    scene_1_image:
      rawCamp.visual_storyboard?.scene_1_image ||
      updatedStoryboard[0]?.imageUrl ||
      generateSceneArtworkSVG(s1Prompt, "16:9", 1, "Baseline & Context", "setup"),
    scene_2_image:
      rawCamp.visual_storyboard?.scene_2_image ||
      updatedStoryboard[1]?.imageUrl ||
      generateSceneArtworkSVG(s2Prompt, "16:9", 2, "Hazard Threshold", "hazard"),
    scene_3_image:
      rawCamp.visual_storyboard?.scene_3_image ||
      updatedStoryboard[2]?.imageUrl ||
      generateSceneArtworkSVG(s3Prompt, "16:9", 3, "Verified Control", "control"),
  };

  updatedStoryboard.forEach((sc) => {
    const key = `scene_${sc.sceneNumber}`;
    if (!visual_storyboard[key]) {
      visual_storyboard[key] = sc.prompt;
    }
    const imgKey = `${key}_image`;
    if (!visual_storyboard[imgKey] && sc.imageUrl) {
      visual_storyboard[imgKey] = sc.imageUrl;
    }
  });

  const rawToolbox = rawCamp.toolboxTalk || ({} as SafetyCampaign["toolboxTalk"]);
  const toolboxTalk = {
    durationMinutes:
      typeof rawToolbox.durationMinutes === "number" && rawToolbox.durationMinutes > 0
        ? rawToolbox.durationMinutes
        : 4,
    openingHook: cleanCampaignText(
      rawToolbox.openingHook,
      `If taking a 60-second shortcut put someone on your crew in harm's way today, would it ever be worth the time saved?`
    ),
    discussionPoints:
      Array.isArray(rawToolbox.discussionPoints) && rawToolbox.discussionPoints.length > 0
        ? rawToolbox.discussionPoints.map((p, i) =>
            cleanCampaignText(p, `Discussion point ${i + 1}: How do we verify controls for ${topic}?`)
          )
        : [
            `What subtle time pressures on our shift tempt us to skip verification for ${topic}?`,
            `How do we actively back up teammates who call a Stop-Work pause?`,
            `What physical safeguard must we verify hands-on before starting work today?`,
          ],
    handsOnChecklist:
      Array.isArray(rawToolbox.handsOnChecklist) && rawToolbox.handsOnChecklist.length > 0
        ? rawToolbox.handsOnChecklist.map((c, i) =>
            cleanCampaignText(c, `Verify critical safety control #${i + 1} prior to work release.`)
          )
        : [
            "Inspect all required PPE and rated safety hardware before entry.",
            "Verify energy isolation and physical safeguards at the point of work.",
            "Confirm emergency stop devices and radio communication channels.",
            "Walk down the work zone perimeter to clear line-of-fire hazards.",
          ],
    crewPledge: cleanCampaignText(
      rawToolbox.crewPledge,
      "We pledge to never trade safety for speed, to support Stop-Work Authority without hesitation, and to bring everyone home whole."
    ),
  };

  const impactMetrics = {
    memorabilityScore: Number(rawCamp.impactMetrics?.memorabilityScore) || 95,
    emotionalResonance: Number(rawCamp.impactMetrics?.emotionalResonance) || 93,
    clarityScore: Number(rawCamp.impactMetrics?.clarityScore) || 97,
    actionableImpact: Number(rawCamp.impactMetrics?.actionableImpact) || 96,
  };

  const rawSim = rawCamp.interactiveScenario;
  const interactiveScenario = {
    title: cleanCampaignText(rawSim?.title, "Shift Decision: The Protocol Crossroad"),
    briefing: cleanCampaignText(
      rawSim?.briefing,
      `Navigate high-pressure operational choices while maintaining zero-harm standards for ${topic}.`
    ),
    steps:
      Array.isArray(rawSim?.steps) && rawSim.steps.length > 0
        ? rawSim.steps.map((st, idx) => ({
            stepId: st.stepId || idx + 1,
            situation: cleanCampaignText(st.situation, `Operational situation ${idx + 1} during ${topic}.`),
            question: cleanCampaignText(st.question, "What is your immediate course of action?"),
            choices:
              Array.isArray(st.choices) && st.choices.length > 0
                ? st.choices.map((ch) => ({
                    text: cleanCampaignText(ch.text, "Verify safety controls before proceeding."),
                    consequence: cleanCampaignText(ch.consequence, "Outcome evaluated against site safety protocol."),
                    riskDelta: typeof ch.riskDelta === "number" ? ch.riskDelta : ch.correct ? -10 : 35,
                    correct: Boolean(ch.correct),
                    explanation: cleanCampaignText(ch.explanation, coreRuleSummary),
                  }))
                : [
                    {
                      text: "Enact Stop-Work Authority and verify physical controls.",
                      consequence: "Hazard is identified and neutralized prior to exposure.",
                      riskDelta: -15,
                      correct: true,
                      explanation: coreRuleSummary,
                    },
                    {
                      text: "Proceed immediately to stay ahead of schedule.",
                      consequence: "Unverified hazard escalates into a critical near-miss.",
                      riskDelta: 45,
                      correct: false,
                      explanation: "Never bypass verification for schedule pressure.",
                    },
                  ],
          }))
        : [
            {
              stepId: 1,
              situation: `Schedule urgency is rising during ${topic}, and a pre-task check reveals an unverified condition.`,
              question: "What is your immediate course of action?",
              choices: [
                {
                  text: "Proceed carefully and verify after startup.",
                  consequence: "Uncontrolled hazard triggers an emergency near-miss.",
                  riskDelta: 45,
                  correct: false,
                  explanation: "Never initiate work with unverified safety barriers.",
                },
                {
                  text: "Pause task start and physically verify all controls first.",
                  consequence: "Defect is caught and corrected safely in minutes.",
                  riskDelta: -15,
                  correct: true,
                  explanation: coreRuleSummary,
                },
              ],
            },
          ],
  };

  const rawMulti = rawCamp.multimediaConcepts;
  const multimediaConcepts = {
    videoScript: {
      title: cleanCampaignText(rawMulti?.videoScript?.title, `${campaignTitle}: 60s Spot`),
      directorNotes: cleanCampaignText(
        rawMulti?.videoScript?.directorNotes,
        "High-contrast industrial realism with crisp mechanical audio cues and grounded voiceover."
      ),
      scenes:
        Array.isArray(rawMulti?.videoScript?.scenes) && rawMulti.videoScript.scenes.length > 0
          ? rawMulti.videoScript.scenes.map((sc) => ({
              time: cleanCampaignText(sc.time, "0:00 - 0:15"),
              visual: cleanCampaignText(sc.visual, `Operational scene for ${topic}`),
              audio: cleanCampaignText(sc.audio, coreRuleSummary),
            }))
          : [
              {
                time: "0:00 - 0:20",
                visual: `Establishing view of ${industry} crew starting pre-task verification.`,
                audio: `VO: "${emotionalHook}"`,
              },
              {
                time: "0:20 - 0:60",
                visual: `Operator applies physical control and confirms zero-risk state.`,
                audio: `VO: "${coreRuleSummary}"`,
              },
            ],
    },
    audioDrama: {
      title: cleanCampaignText(rawMulti?.audioDrama?.title, "Voices of the Shift"),
      format: cleanCampaignText(rawMulti?.audioDrama?.format, "3-Minute Spatial Audio Spot"),
      characters:
        Array.isArray(rawMulti?.audioDrama?.characters) && rawMulti.audioDrama.characters.length > 0
          ? rawMulti.audioDrama.characters
          : ["Narrator", "Lead Operator", "Shift Supervisor"],
      dialogueSnippet: cleanCampaignText(
        rawMulti?.audioDrama?.dialogueSnippet,
        `LEAD: Hold on—we verify the barrier physically before anyone steps in.\nSUPERVISOR: Good call. Take the extra minute and lock it down.`
      ),
    },
    posterConcept: {
      headline: cleanCampaignText(rawMulti?.posterConcept?.headline, "SAFETY IS NON-NEGOTIABLE."),
      subheadline: cleanCampaignText(rawMulti?.posterConcept?.subheadline, slogan),
      callToAction: cleanCampaignText(rawMulti?.posterConcept?.callToAction, coreRuleSummary),
      designStyle: cleanCampaignText(rawMulti?.posterConcept?.designStyle, "Bold Industrial Swiss Typography"),
    },
    socialMicroContent: {
      slackTeamsTip: cleanCampaignText(
        rawMulti?.socialMicroContent?.slackTeamsTip,
        `Shift Safety Pulse — ${topic}: ${coreRuleSummary}`
      ),
      instagramCarousel:
        Array.isArray(rawMulti?.socialMicroContent?.instagramCarousel) &&
        rawMulti.socialMicroContent.instagramCarousel.length > 0
          ? rawMulti.socialMicroContent.instagramCarousel
          : [
              `SLIDE 1: ${emotionalHook}`,
              `SLIDE 2: Core Rule — ${coreRuleSummary}`,
              `SLIDE 3: ${slogan}`,
            ],
      digitalSignageLoop: cleanCampaignText(
        rawMulti?.socialMicroContent?.digitalSignageLoop,
        `SITE PROTOCOL: ${coreRuleSummary}`
      ),
    },
    socialPlatforms: rawMulti?.socialPlatforms,
  };

  const knowledgeQuiz =
    Array.isArray(rawCamp.knowledgeQuiz) && rawCamp.knowledgeQuiz.length > 0
      ? rawCamp.knowledgeQuiz.map((q) => ({
          question: cleanCampaignText(q.question, `What is the required control for ${topic}?`),
          options:
            Array.isArray(q.options) && q.options.length > 1
              ? q.options.map((o) => cleanCampaignText(o, "Verify safety protocol"))
              : [
                  "Proceed without checking to save time",
                  "Pause work, isolate hazards, and physically verify controls",
                  "Delegate verification to the next shift",
                ],
          correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 1,
          explanation: cleanCampaignText(q.explanation, coreRuleSummary),
        }))
      : [
          {
            question: `What is the primary life-saving priority when executing ${topic}?`,
            options: [
              "Rely solely on verbal handovers to maintain speed",
              "Physically verify all controls and use Stop-Work Authority if conditions are uncertain",
              "Skip secondary checks during short tasks",
            ],
            correctIndex: 1,
            explanation: coreRuleSummary,
          },
        ];

  return {
    ...rawCamp,
    id: rawCamp.id || `camp_${Date.now()}`,
    createdAt: rawCamp.createdAt || new Date().toISOString(),
    topic,
    industry,
    audience,
    archetype,
    campaignTitle,
    slogan,
    emotionalHook,
    coreRuleSummary,
    impactMetrics,
    narrative,
    storyboard: updatedStoryboard,
    visual_storyboard,
    toolboxTalk,
    interactiveScenario,
    multimediaConcepts,
    knowledgeQuiz,
  };
}
