import { useCallback } from "react";

import {
    useDropzone
} from "react-dropzone";

import {
    UploadCloud,
    FileSpreadsheet
} from "lucide-react";


function UploadBox({
    selectedFile,
    setSelectedFile
}) {

    const onDrop =
        useCallback(
            (acceptedFiles) => {

                if (
                    acceptedFiles.length > 0
                ) {

                    setSelectedFile(
                        acceptedFiles[0]
                    );

                }

            },
            [
                setSelectedFile
            ]
        );


    const {
        getRootProps,
        getInputProps,
        isDragActive
    } =
        useDropzone({

            onDrop,

            accept: {

                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
                    [".xlsx"],

                "application/vnd.ms-excel":
                    [".xls"]

            },

            multiple: false

        });


    return (

        <div className="upload-section">

            <div
                {...getRootProps()}
                className={`
                    upload-dropzone
                    ${isDragActive
                        ? "upload-dropzone-active"
                        : ""}
                `}
            >

                <input
                    {...getInputProps()}
                />


                <div className="upload-icon">

                    <UploadCloud
                        size={27}
                    />

                </div>


                <div className="upload-copy">

                    <strong>
                        {isDragActive
                            ? "Drop your file here"
                            : "Drop your Excel file here"}
                    </strong>


                    <span>
                        or click to browse
                    </span>

                </div>


                <div className="supported-files">
                    XLSX / XLS
                </div>

            </div>


            <div className="selected-file">

                <div className="selected-file-icon">

                    <FileSpreadsheet
                        size={18}
                    />

                </div>


                <div>

                    <span>
                        SELECTED FILE
                    </span>


                    <strong>

                        {selectedFile
                            ? selectedFile.name
                            : "No file selected"}

                    </strong>

                </div>

            </div>

        </div>

    );
}


export default UploadBox;