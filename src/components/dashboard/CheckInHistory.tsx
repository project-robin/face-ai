import { motion } from 'framer-motion';
import { CheckCircle2, Circle, Calendar, MessageSquare, Image as ImageIcon, Smile, Meh, Frown } from 'lucide-react';

interface CheckIn {
  id: string;
  check_in_date: string;
  completed_form: boolean;
  mood_rating: number | null;
  notes: string | null;
  photo_url: string | null;
  week_number: number | null;
}

interface CheckInHistoryProps {
  checkIns: CheckIn[];
}

export function CheckInHistory({ checkIns }: CheckInHistoryProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getMoodIcon = (rating: number | null) => {
    if (!rating) return null;
    if (rating >= 4) return <Smile className="w-4 h-4 text-green-500" />;
    if (rating >= 3) return <Meh className="w-4 h-4 text-yellow-500" />;
    return <Frown className="w-4 h-4 text-red-500" />;
  };

  const getMoodLabel = (rating: number | null) => {
    if (!rating) return 'No mood logged';
    if (rating === 5) return 'Great';
    if (rating === 4) return 'Good';
    if (rating === 3) return 'Okay';
    if (rating === 2) return 'Not great';
    return 'Struggling';
  };

  if (checkIns.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="p-8 text-center rounded-xl bg-neutral-50"
      >
        <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Calendar className="w-8 h-8 text-neutral-400" />
        </div>
        <h3 className="text-xl font-normal text-black mb-2">No Check-Ins Yet</h3>
        <p className="text-sm text-neutral-600 max-w-md mx-auto">
          Complete your first weekly check-in to start building your consistency streak!
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="p-6 md:p-8"
    >
      <h2 className="text-xl md:text-2xl font-normal text-black mb-6 tracking-tight">
        Check-In History
      </h2>

      <div className="space-y-4">
        {checkIns.map((checkIn, index) => (
          <motion.div
            key={checkIn.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 + index * 0.05 }}
            className={`relative pl-8 pb-4 ${
              index !== checkIns.length - 1 ? 'border-l-2 border-neutral-200' : ''
            }`}
          >
            {/* Timeline Dot */}
            <div className="absolute left-0 top-0 -translate-x-[9px]">
              {checkIn.completed_form ? (
                <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-3 h-3 text-white" />
                </div>
              ) : (
                <div className="w-4 h-4 bg-neutral-300 rounded-full flex items-center justify-center">
                  <Circle className="w-2 h-2 text-neutral-500" />
                </div>
              )}
            </div>

            {/* Content */}
            <div className="bg-neutral-50/50 rounded-lg p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-black">
                      {formatDate(checkIn.check_in_date)}
                    </span>
                    {checkIn.week_number && (
                      <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                        Week {checkIn.week_number}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {getMoodIcon(checkIn.mood_rating)}
                    <span className="text-xs text-neutral-600">
                      {getMoodLabel(checkIn.mood_rating)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {checkIn.photo_url && (
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center" title="Photo uploaded">
                      <ImageIcon className="w-3 h-3 text-blue-600" />
                    </div>
                  )}
                  {checkIn.notes && (
                    <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center" title="Notes added">
                      <MessageSquare className="w-3 h-3 text-purple-600" />
                    </div>
                  )}
                </div>
              </div>

              {checkIn.notes && (
                <div className="mt-3 pt-3 border-t border-neutral-200">
                  <p className="text-xs text-neutral-700 italic line-clamp-2">
                    "{checkIn.notes}"
                  </p>
                </div>
              )}

              {!checkIn.completed_form && (
                <p className="text-xs text-neutral-500 mt-2">
                  Viewed but not completed
                </p>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Summary */}
      <div className="mt-6 pt-6 border-t border-neutral-300 flex items-center justify-between text-sm">
        <span className="text-neutral-600">
          Total check-ins: <strong className="text-black font-medium">{checkIns.length}</strong>
        </span>
        <span className="text-neutral-600">
          Completed: <strong className="text-black font-medium">
            {checkIns.filter(c => c.completed_form).length}
          </strong>
        </span>
      </div>
    </motion.div>
  );
}
