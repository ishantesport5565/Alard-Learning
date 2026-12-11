import { getLocalizedTopicContent } from "@/lib/localize";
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
    const localized = getLocalizedTopicContent(question, languageMode);

    const pick = (en: string, hi: string, hinglish: string) =>
      languageMode === "hi" ? hi : languageMode === "hinglish" ? hinglish : en;

    // 1. Sincere question about being an AI
    if (/\b(are you (an )?ai|bot|robot|human|chatgpt|gemini)\b/i.test(qLower)) {
      return {
        reply: pick(
          `Yep, I'm an AI tutor built right into this app to help you master "${question.topic}"! Now back to studying — want a super simple breakdown or a quick 1-question check?`,
          `हाँ, मैं इस app में बना एक AI tutor हूँ जो आपको "${question.topic}" आसान भाषा में समझाने के लिए है! चलो अब पढ़ाई पर वापस आते हैं — एक आसान उदाहरण देखें या एक छोटा सवाल हल करें?`,
          `Haan yaar, main ek AI tutor hoon jo tumhe "${question.topic}" easily samjhane ke liye banaya gaya hai! Chalo ab topic pe wapas aate hain — simple example dekhein ya ek quick question try karein?`
        ),
        provider: this.name,
      };
    }

    // 2. Student feels lost / confused -> backtrack to prerequisite + missing basics
    if (
      /\b(lost|confused|don'?t understand|didn'?t get|no idea|samajh nahi|samajh ni|basic|scratch|what is|kya hota|prerequisite)\b/i.test(
        qLower
      )
    ) {
      const prereq = prerequisites[0];
      const basic = localized.missing_basics[0];

      if (prereq) {
        return {
          reply: pick(
            `No worries at all — let's step back one level first! Before "${question.topic}", it helps to lock in "${prereq.topic}".\n\nHere's the quick idea: ${prereq.simple_explanation}\n\nDoes that first piece feel clearer now?`,
            `बिल्कुल टेंशन मत लो! "${question.topic}" समझने से पहले एक छोटा basic साफ कर लेते हैं — "${prereq.topic}"।\n\nआसान भाषा में: ${prereq.simple_explanation}\n\nअब बताओ, क्या यह पहला हिस्सा थोड़ा साफ हुआ?`,
            `Koi baat nahi, bilkul tension mat lo! "${question.topic}" se pehle "${prereq.topic}" clear karna zaroori hai.\n\nSimple shabdon mein: ${prereq.simple_explanation}\n\nAb batao, kya yeh basic clear hua?`
          ),
          provider: this.name,
        };
      }

      if (basic) {
        return {
          reply: pick(
            `Totally fine! Let's start from the very first building block — **${basic.term}**: ${basic.explanation}\n\nWith that in mind: ${localized.simple_explanation}\n\nWant me to walk through a real-life example next?`,
            `बिल्कुल आराम से समझते हैं! पहले यह छोटी सी बात याद रखो — **${basic.term}**: ${basic.explanation}\n\nअब मुख्य बात देखो: ${localized.simple_explanation}\n\nक्या अब थोड़ा आसान लगा?`,
            `Bilkul aaram se samajhte hain! Pehle yeh chhota sa basic yaad rakho — **${basic.term}**: ${basic.explanation}\n\nAb main concept dekho: ${localized.simple_explanation}\n\nAb thoda clear laga?`
          ),
          provider: this.name,
        };
      }
    }

    // 3. Hint request
    if (/\b(hint|clue|stuck|help|madad)\b/i.test(qLower)) {
      const hintPoint =
        localized.key_points[0] ||
        localized.missing_basics[0]?.explanation ||
        localized.simple_explanation;
      return {
        reply: pick(
          `Here's a quick nudge without spoiling it: ${hintPoint}\n\nTake a guess based on that — what do you think?`,
          `चलो एक छोटा सा hint देता हूँ: ${hintPoint}\n\nअब सोच कर बताओ — आपका guess क्या है?`,
          `Chalo ek chhota sa hint deta hoon: ${hintPoint}\n\nIsse soch ke dekho — tumhara guess kya hai?`
        ),
        provider: this.name,
      };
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
        return {
          reply: pick(
            `Love the energy! Try this quick check-in question:\n\n${promptText}\n\nDrop your answer below!`,
            `बढ़िया! एक छोटा सा सवाल try करो:\n\n${promptText}\n\nअपना जवाब नीचे लिखो!`,
            `Badiya! Ek quick check-in question try karo:\n\n${promptText}\n\nApna answer type karo!`
          ),
          provider: this.name,
        };
      }
    }

    // 5. Real-life or funny example request
    if (/\b(example|funny|real|analogy|story|udahaaran|samjhao)\b/i.test(qLower)) {
      return {
        reply: pick(
          `Here's a super easy way to picture it:\n\n**Real life:** ${localized.real_life_example}\n\n**Funny analogy:** ${localized.funny_example}\n\nMakes sense? Want to test yourself with 1 quick question?`,
          `देखो, इसे ऐसे समझो:\n\n**असली जिंदगी:** ${localized.real_life_example}\n\n**मजेदार उदाहरण:** ${localized.funny_example}\n\nसमझ आया? एक छोटा सवाल पूछूं?`,
          `Yeh dekho ek mast example:\n\n**Real life:** ${localized.real_life_example}\n\n**Funny angle:** ${localized.funny_example}\n\nAb batao, concept dimaag mein baitha?`
        ),
        provider: this.name,
      };
    }

    // 6. Exam answer / revision points request
    if (/\b(exam|answer|write|points|revision|summary|likhna)\b/i.test(qLower)) {
      const pts = localized.key_points.map((p) => `- ${p}`).join("\n");
      return {
        reply: pick(
          `Here are the crisp key points to nail this in the exam:\n${pts}\n\nStructured exam answer:\n${localized.exam_answer}`,
          `Exam में लिखने के लिए ये मुख्य बातें याद रखो:\n${pts}\n\nपूरा उत्तर:\n${localized.exam_answer}`,
          `Exam mein likhne ke liye yeh key points yaad rakho:\n${pts}\n\nFull answer:\n${localized.exam_answer}`
        ),
        provider: this.name,
      };
    }

    // 7. Default helpful explanation + check-in
    return {
      reply: pick(
        `Here's the clean takeaway for "${question.topic}":\n\n${localized.simple_explanation}\n\nFun way to remember it: ${localized.funny_example}\n\nWant to see the exam answer, or try a 1-question check?`,
        `चलो "${question.topic}" को बहुत आसान रखते हैं:\n\n${localized.simple_explanation}\n\nयाद रखने का मजेदार तरीका: ${localized.funny_example}\n\nक्या आपको इसका exam answer देखना है या एक छोटा quiz करें?`,
        `Chalo "${question.topic}" ko simple rakhte hain:\n\n${localized.simple_explanation}\n\nYaad rakhne ka best tarika: ${localized.funny_example}\n\nKya tumhein iska exam answer chahiye ya ek quick quiz try karein?`
      ),
      provider: this.name,
    };
  }
}
