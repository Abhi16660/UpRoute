import {
  ArrowRight,
  Loader2
} from "lucide-react";


function GenerateButton({
  selectedFile,
  loading,
  onGenerate
}) {

  return (

      <button
          className="generate-button"
          onClick={onGenerate}
          disabled={
              !selectedFile ||
              loading
          }
      >

          {loading ? (

              <>
                  <Loader2
                      size={18}
                      className="button-spinner"
                  />

                  Preparing your question banks...

              </>

          ) : (

              <>
                  Prepare Question Banks

                  <ArrowRight
                      size={18}
                  />

              </>

          )}

      </button>
  );
}


export default GenerateButton;