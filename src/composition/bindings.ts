import { userRepository } from "../modules/user/adapters/user_repository.ts";
import { authRepository } from "../modules/auth/adapters/auth_repository.ts";
import { questionRepository } from "../modules/question/adapters/question_repository.ts";
import { practiceRepository } from "../modules/practice/adapters/practice_repository.ts";
import { attemptRepository } from "../modules/practice/adapters/attempt_repository.ts";
import { highlightRepository } from "../modules/highlight/adapters/highlight_repository.ts";
import { bookmarkRepository } from "../modules/bookmark/adapters/bookmark_repository.ts";
import { noteRepository } from "../modules/note/adapters/note_repository.ts";
import { certificateRepository } from "../modules/certificate/adapters/certificate_repository.ts";
import { serverClient } from "../infrastructure/supabase/server_client.ts";
export function bindings(db = serverClient()) {
  return {
    auth: authRepository(db),
    user: userRepository(db),
    practice: practiceRepository(db),
    forActor: (id: string) => certificateRepository(db, id),
    question: questionRepository,
    attempt: attemptRepository,
    highlight: highlightRepository,
    note: noteRepository,
    bookmark: bookmarkRepository,
  };
}
export function dataStore() {
  return certificateRepository(serverClient(), "data-cli");
}
