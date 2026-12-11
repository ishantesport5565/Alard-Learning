import { RevisionClient } from "@/components/RevisionClient";
import { getAllQuestions, getQuestionBank } from "@/lib/questions";

export default function RevisionPage() {
  const bank = getQuestionBank();
  const questions = getAllQuestions();

  return <RevisionClient subjects={bank.subjects} questions={questions} />;
}
