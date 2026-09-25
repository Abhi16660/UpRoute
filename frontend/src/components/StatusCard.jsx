import { CheckCircle2, Loader2 } from "lucide-react";

function StatusCard({ loading }) {
  return (
    <div className="mt-8 bg-white/5 border border-white/10 rounded-2xl p-5">

      <h3 className="text-white font-semibold mb-4">
        Status
      </h3>

      <div className="flex items-center gap-3">

        {loading ? (
          <>
            <Loader2 className="animate-spin text-blue-400" />
            <span className="text-gray-300">
              Processing...
            </span>
          </>
        ) : (
          <>
            <CheckCircle2 className="text-green-400" />
            <span className="text-gray-300">
              Waiting for file...
            </span>
          </>
        )}

      </div>

    </div>
  );
}

export default StatusCard;