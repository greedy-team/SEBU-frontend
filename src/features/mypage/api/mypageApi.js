import client from "../../../api/client";

export const getMyPage = async (config) => {
  const response = await client.get("/users/me/mypage", config);
  return response.data.data; // throw 방식으로 변경
};

export const saveLaboratoryPreference = async (selection, config) => {
  const response = await client.put("/users/me/laboratory-preference", selection, config);
  return response.data.data.preference;
};

export const generateLaboratoryRecommendation = async (preferenceVersion, config) => {
  const response = await client.post("/users/me/laboratory-recommendation", { preferenceVersion }, {
    ...config,
    timeout: 60000,
  });
  return response.data.data;
};

export const updateProfile = async (profileData, config) => {
  try {
    const response = await client.put("/users/me/profile", {
      grade: profileData.grade,
      gpaBand: profileData.gpaBand,
      introduction: profileData.introduction,
    }, config);
    return response.data.data;
  } catch (error) {
    const err = new Error(
      error.response?.data?.error?.message || "저장에 실패했습니다.",
    );
    err.code = error.response?.data?.error?.code;
    err.fieldErrors = error.response?.data?.error?.fieldErrors;
    throw err;
  }
};

export const deleteAccount = async () => {
  await client.delete("/users/me");
};
