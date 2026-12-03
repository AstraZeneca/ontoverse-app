import { Box, IconButton, Link, Typography } from "@mui/material";
import { copyTextToClipboard, getGGScholarUrlByDoi } from "@/lib/utils/srtingUtils";
import { AppItemNode } from "@/lib/items/app-types";
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';

export const ItemDetailsPanel = ({ d }: { d: AppItemNode }) => {
    const { title, year, props } = d;
    // Backward-compat: older dumps used publication_title
    const publicationTitle = (props as unknown as { publication_title: string })?.publication_title || props?.journal || "";

    try {
        return (
            <Box m={2} flex={"1"}>
                <Typography variant="h6" gutterBottom component="div">
                    <Link target="_blank" href={props?.url ||getGGScholarUrlByDoi(props?.doi)}>
                        {title}
                    </Link>
                </Typography>
                <Typography variant="body2" gutterBottom sx={{ fontStyle: 'italic' }}>
                    {props?.all_authors.join(', ')}
                </Typography>
                <Typography variant="subtitle2" gutterBottom component="div">
                    {`${ publicationTitle }, ${year}`}
                </Typography>
                <Typography variant="body2" paragraph={true} gutterBottom component="p">
                    {props?.abstract || ""}
                </Typography>
            </Box>
        );
    } catch (error) {
        console.error("An error occurred while rendering Item Details:", error,'Something went wrong! Check if the data structure is valid:',d);
        return (
            <Box m={2} flex={"1"}>
                <Typography variant="h6" color="error">Oops! Something went wrong. </Typography>
                <IconButton color="error" size='small' aria-label='Copy to clipboard' onClick={(e)=>{e.stopPropagation();copyTextToClipboard(JSON.stringify(d))}}>
                    <ContentCopyOutlinedIcon />
                    <Typography variant="subtitle2" color="error">Copy the data and double-check if it’s correct!</Typography>
                </IconButton>
            </Box>
        )
    }
};

export default ItemDetailsPanel;
