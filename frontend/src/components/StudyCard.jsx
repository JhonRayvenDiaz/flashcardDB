export default function StudyCard({ card, flipped, onFlip, marked }) {
  return (
    <div className="relative">
      {marked && (
        <span
          className={`absolute right-3 top-3 z-10 rounded-full px-3 py-1 text-xs font-medium ${
            marked === 'known' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          {marked === 'known' ? 'Marked: Known' : 'Marked: Need review'}
        </span>
      )}

      <div className="flip-scene h-64 w-full min-[400px]:h-72 sm:h-80 md:h-96">
        <div
          className={`flip-inner cursor-pointer ${flipped ? 'is-flipped' : ''}`}
          onClick={onFlip}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onFlip();
            }
          }}
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={flipped ? 'Answer shown. Activate to show the question.' : 'Question shown. Activate to reveal the answer.'}
        >
          {/* Front: the question */}
          <div className="flip-face card p-6" aria-hidden={flipped}>
            <div className="m-auto w-full text-center">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                Question
              </p>
              <p className="whitespace-pre-wrap break-words text-lg font-medium text-slate-800 sm:text-2xl">
                {card.question}
              </p>
            </div>
          </div>

          {/* Back: the answer */}
          <div className="flip-face flip-back rounded-2xl bg-indigo-600 p-6 shadow-sm" aria-hidden={!flipped}>
            <div className="m-auto w-full text-center text-white">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-indigo-200">
                Answer
              </p>
              <p className="whitespace-pre-wrap break-words text-lg font-medium sm:text-2xl">
                {card.answer}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}