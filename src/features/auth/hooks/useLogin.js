import { useState } from "react";
import { track } from "../../../usage/client";
import { useNavigate, useLocation } from "react-router-dom";
import { sejongLogin } from "../api/authApi";
import { useAuthStore } from "../../../store/authStore";

export const useLogin = ({ onRecoveryRequired } = {}) => {
  const setAuth = useAuthStore((state) => state.setAuth);
  const [isLoading, setIsLoading] = useState(false);
  const [errorInfo, setErrorInfo] = useState({ message: "", field: null });

  const navigate = useNavigate();
  const location = useLocation();

  const executeLogin = async (studentId, password, onAuthFail) => {
    if (!studentId.trim()) {
      setErrorInfo({ message: "학번을 입력해주세요.", field: "studentId" });
      onAuthFail("studentId");
      return;
    }
    if (!password.trim()) {
      setErrorInfo({ message: "비밀번호를 입력해주세요.", field: "password" });
      onAuthFail("password");
      return;
    }

    setIsLoading(true);
    setErrorInfo({ message: "", field: null });

    try {
      const { ok, result } = await sejongLogin(studentId, password);

      if (!ok || !result.success) {
        void track('sebu_action_failed', { action: 'login', error_code: 'request_failed' });
        const errorCode = result.error?.code;

        // 탈퇴 후 복구 대기시간 미경과
        if (errorCode === "ACCOUNT_RECOVERY_COOLDOWN") {
          setErrorInfo({
            message:
              result.error?.message ||
              "아직 계정 복구 대기 시간이 지나지 않았습니다. 잠시 후 다시 시도해주세요.",
            field: "global",
          });
          return;
        }

        setErrorInfo({
          message: result.error?.message || "로그인에 실패했습니다.",
          field: "global",
        });
        if (errorCode === "SEJONG_AUTH_FAILED") onAuthFail("auth_failed");
        return;
      }

      const { loginStatus, user, recoveryExpiresIn, recoverableUntil } =
        result.data;

      // 복구 가능 상태
      if (loginStatus === "RECOVERY_REQUIRED") {
        onRecoveryRequired?.({ recoveryExpiresIn, recoverableUntil });
        return;
      }

      // 정상 로그인 (AUTHENTICATED). 신규 회원도 같은 흐름이다 —
      // 이용약관·개인정보 동의는 로그인 화면의 필수 체크박스에서 매번 받는다.
      setAuth(user);
      void track('sebu_login_succeeded');

      const from = location.state?.from;
      if (!from || from === "/login") {
        navigate("/");
      } else {
        navigate(from);
      }
    } catch (error) {
      void track('sebu_action_failed', { action: 'login', error_code: 'network_error' });
      setErrorInfo({ message: "서버와 연결할 수 없습니다.", field: "global" });
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = (field) => {
    if (errorInfo.field === field) setErrorInfo({ message: "", field: null });
  };

  return { executeLogin, isLoading, errorInfo, clearError };
};
