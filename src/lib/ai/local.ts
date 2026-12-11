import type {
  TeacherChatMessage,
  TeacherProvider,
  TeacherReply,
  TeacherRequestContext,
} from "./types";

function pickLastUserMessage(messages: TeacherChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") return messages[i].content.trim();
  }
  return "";
}

export class LocalTeacherProvider implements TeacherProvider {
  readonly name = "local";

  async generateReply(params: {
    messages: TeacherChatMessage[];
    context: TeacherRequestContext;
  }): Promise<TeacherReply> {
    const userText = pickLastUserMessage(params.messages);
    const qLower = userText.toLowerCase();
    const { question, prerequisites, languageMode } = params.context;
    const isHinglish = languageMode === "hinglish";

    // 1. Sincere question about being an AI
    if (/\b(are you (an )?ai|bot|robot|human|chatgpt|gemini)\b/i.test(qLower)) {
      const reply = isHinglish
        ? `Haan yaar, main ek AI tutor hoon jo tumhe "${question.topic}" easily samjhane ke liye banaya gaya hai! Chalo ab topic pe wapas aate hain — kya tum "${question.topic}" ka simple example dekhna chahoge ya ek quick question try karein?`
        : `Yep, I'm an AI tutor built right into this app to help you master "${question.topic}"! Now back to studying — want a super simple breakdown or a quick 1-question check?`;
      return { reply, provider: this.name };
    }

    // 2. Student feels lost / confused -> backtrack to prerequisite + missing basics
    if (
      /\b(lost|confused|don'?t understand|didn'?t get|no idea|samajh nahi|samajh ni|basic|scratch|what is|kya hota|prerequisite)\b/i.test(
        qLower
      )
    ) {
      const prereq = prerequisites[0];
      const basic = question.missing_basics[0];

      if (prereq) {
        const reply = isHinglish
          ? `Koi baat nahi, bilkul tension mat lo! Is topic se pehle ek basic idea clear karna zaroori hai — "${prereq.topic}".\n\nSimple shabdon mein: ${prereq.simple_explanation}\n\nAb batao, kya yeh basic clear hua? Agar haan, toh ab "${question.topic}" ekdum easy lagega!`
          : `No worries at all — let's step back one level first! Before "${question.topic}", it helps to lock in "${prereq.topic}".\n\nHere's the quick idea: ${prereq.simple_explanation}\n\nDoes that first piece feel clearer now?`;
        return { reply, provider: this.name };
      }

      if (basic) {
        const reply = isHinglish
          ? `Bilkul aaram se samajhte hain! Pehle yeh chhota sa basic yaad rakho — **${basic.term}**: ${basic.explanation}\n\nAb main concept dekho: ${question.simple_explanation}\n\nAb thoda clear laga?`
          : `Totally fine! Let's start from the very first building block — **${basic.term}**: ${basic.explanation}\n\nWith that in mind: ${question.simple_explanation}\n\nWant me to walk through a real-life example next?`;
        return { reply, provider: this.name };
      }
    }

    // 3. Hint request
    if (/\b(hint|clue|stuck|help|madad)\b/i.test(qLower)) {
      const hintPoint =
        question.key_points[0] ||
        question.missing_basics[0]?.explanation ||
        question.simple_explanation;
      const reply = isHinglish
        ? `Chalo ek chhota sa hint deta hoon: ${hintPoint}\n\nIsse soch ke dekho — tumhara guess kya hai?`
        : `Here's a quick nudge without spoiling it: ${hintPoint}\n\nTake a guess based on that — what do you think?`;
      return { reply, provider: this.name };
    }

    // 4. Test / quiz request
    if (/\b(test|quiz|question|practice|ask me|pucho)\b/i.test(qLower)) {
      const sampleGame = question.game_questions[0];
      if (sampleGame) {
        let promptText = sampleGame.prompt;
        if (sampleGame.type === "mcq") {
          promptText +=
            "\n" +
            sampleGame.options
              .map((opt, idx) => `${String.fromCharCode(97 + idx)}) ${opt}`)
              .join("\n");
        }
        const reply = isHinglish
          ? `Badiya! Ek quick check-in question try karo:\n\n${promptText}\n\nApna answer type karo!`
          : `Love the energy! Try this quick check-in question:\n\n${promptText}\n\nDrop your answer below!`;
        return { reply, provider: this.name };
      }
    }

    // 5. Real-life or funny example request
    if (/\b(example|funny|real|analogy|story|udahaaran|samjhao)\b/i.test(qLower)) {
      const reply = isHinglish
        ? `Yeh dekho ek mast example:\n\n**Real life:** ${question.real_life_example}\n\n**Funny angle:** ${question.funny_example}\n\nAb batao, concept dimaag mein baitha?`
        : `Here's a super easy way to picture it:\n\n**Real life:** ${question.real_life_example}\n\n**Funny analogy:** ${question.funny_example}\n\nMakes sense? Want to test yourself with 1 quick question?`;
      return { reply, provider: this.name };
    }

    // 6. Exam answer / revision points request
    if (/\b(exam|answer|write|points|revision|summary|likhna)\b/i.test(qLower)) {
      const pts = question.key_points.map((p) => `- ${p}`).join("\n");
      const reply = isHinglish
        ? `Exam mein likhne ke liye yeh key points yaad rakho:\n${pts}\n\nFull answer:\n${question.exam_answer}`
        : `Here are the crisp key points to nail this in the exam:\n${pts}\n\nStructured exam answer:\n${question.exam_answer}`;
      return { reply, provider: this.name };
    }

    // 7. Check if student answered the quick check-in or said something short/on-topic
    const reply = isHinglish
      ? `Chalo "${question.topic}" ko simple rakhte hain:\n\n${question.simple_explanation}\n\nYaad rakhne ka best tarika: ${question.funny_example}\n\nKya tumhein iska exam answer chahiye ya ek quick quiz try karein?`
      : `Here's the clean takeaway for "${question.topic}":\n\n${question.simple_explanation}\n\nFun way to remember it: ${question.funny_example}\n\nWant to see the exam answer, or try a 1-question check?`;

    return { reply, provider: this.name };
  }
}
