import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Student, Exam, ExamSubmission } from '../types';

/**
 * Captures an HTML element and downloads it as a PDF
 */
export const downloadElementAsPDF = async (
    elementId: string,
    filename: string,
    orientation: 'portrait' | 'landscape' = 'portrait'
): Promise<boolean> => {
    try {
        const element = document.getElementById(elementId);
        if (!element) {
            console.error(`Element with id ${elementId} not found`);
            return false;
        }

        // Add a temporary class to ensure it's fully visible and styled for print if needed
        element.classList.add('pdf-exporting');

        const canvas = await html2canvas(element, {
            scale: 2, // Higher resolution
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        });

        element.classList.remove('pdf-exporting');

        const imgData = canvas.toDataURL('image/png');

        // A4 dimensions in mm
        const pdfWidth = orientation === 'portrait' ? 210 : 297;
        const pdfHeight = orientation === 'portrait' ? 297 : 210;

        const pdf = new jsPDF({
            orientation: orientation,
            unit: 'mm',
            format: 'a4'
        });

        const imgProps = pdf.getImageProperties(imgData);
        const margin = 10;

        // Calculate dimensions to fit width
        const renderWidth = pdfWidth - (margin * 2);
        const renderHeight = (imgProps.height * renderWidth) / imgProps.width;

        // If the content is taller than one page, we just let it scale down to fit one page for simplicity
        // For multi-page, we'd need to slice the canvas, but for dashboards scaling to fit is usually better
        let finalHeight = renderHeight;
        let finalWidth = renderWidth;

        if (renderHeight > (pdfHeight - (margin * 2))) {
            const scaleDown = (pdfHeight - (margin * 2)) / renderHeight;
            finalHeight = renderHeight * scaleDown;
            finalWidth = renderWidth * scaleDown;

            // Center horizontally if scaled down
            const xOffset = margin + ((renderWidth - finalWidth) / 2);
            pdf.addImage(imgData, 'PNG', xOffset, margin, finalWidth, finalHeight);
        } else {
            pdf.addImage(imgData, 'PNG', margin, margin, finalWidth, finalHeight);
        }

        pdf.save(`${filename}.pdf`);
        return true;
    } catch (error) {
        console.error('Error generating PDF:', error);
        return false;
    }
};
