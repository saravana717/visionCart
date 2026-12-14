package com.visioncart.dto.catalog;

import com.visioncart.entity.enums.*;

import java.util.List;

public record ProductFilterFacets(
        List<String> brands,
        List<String> colors,
        List<FrameShape> frameShapes,
        List<FrameMaterial> frameMaterials,
        List<LensType> lensTypes,
        List<Gender> genders,
        List<FrameSize> frameSizes
) {}
