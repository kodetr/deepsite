/* eslint-disable @typescript-eslint/no-explicit-any */
import { toast } from "react-toastify";
import { MdSave } from "react-icons/md";

function DeployButton({
  html
}: {
  html: string;
}) {
  return (
    <div className="flex items-center justify-end gap-5">
      <button
        className="max-md:hidden relative cursor-pointer flex-none flex items-center justify-center rounded-md text-xs font-semibold leading-4 py-1.5 px-3 hover:bg-gray-700 text-gray-100 shadow-sm dark:shadow-highlight/20 bg-gray-800"
        onClick={
          () => {
          const blob = new Blob([html], { type: "text/html" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = "project.html";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
          toast.success("Project saved successfully!");
          }
        }
        >
        <MdSave className="mr-1 text-base" />
            Save Project
      </button>
    </div>
    

    
  );
}

export default DeployButton;
