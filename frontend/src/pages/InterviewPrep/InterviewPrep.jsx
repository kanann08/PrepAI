import  { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import moment from "moment";
import {AnimatePresence,motion} from "framer-motion";
import { LuCircleAlert, LuListCollapse } from 'react-icons/lu';
import SpinnerLoader from '../../components/Loader/SpinnerLoader';
import {toast} from "react-hot-toast"
import DashboardLayout from '../../components/Layouts/DashboardLayout';
import RoleInfoHeader from './components/RoleInfoHeader';
import axiosInstance from '../../utils/axiosInstance';
import { API_PATHS } from '../../utils/apiPaths';
import QuestionCard from '../../components/Cards/questionCard';
import AIResponsePreview from './components/AIResponsePreview';
import Drawer from '../../components/Drawer';
import SkeletonLoader from '../../components/Loader/SkeletonLoader';

const InterviewPrep = () => {
    const { sessionId } = useParams();

    const [sessionData,setSessionData] = useState(null);
    const [errorMsg ,setErrorMsg] = useState("");

    const [openLearnMoreDrawer , setOpenLearnMoreDrawer] = useState(false);
    const [explanation , setExplation] = useState(null);

    const [isLoading ,setISLoading] = useState(false);
    const [isUpdateLoader , setISUpdateLoader] = useState(false);
    //Fetch session data by session id
    const fetchSessionDetailsById = async () => {
        try{
            const response = await axiosInstance.get(
                API_PATHS.SESSION.GET_ONE(sessionId)
            );
            
            if(response.data&& response.data.session){
                setSessionData(response.data.session);
            }
        }catch(error){
            console.error("Error:",error);
        }
    };

    //Generate concept Explation
    const generateConceptExplanation = async (question) => {
        try{
            setErrorMsg("");
            setExplation(null);

            setISLoading(true);
            setOpenLearnMoreDrawer(true);

            const response = await axiosInstance.post(
                API_PATHS.AI.GENERATE_EXPLANATION,
                {
                    question:question
                }
            );
            if(response.data){
                setExplation(response.data);
            }
        }catch(error){
            setExplation(null);
            setErrorMsg("Failed to generate explanation, Try again later")
            toast.error("Failed to generate explanation.");
            console.error("Error:",error);
        }finally{
            setISLoading(false);
        }
    };

    //pin Question 
    const toogleQuestionPinStatus = async (questionId) => {
        try{
            const response = await axiosInstance.post(
                API_PATHS.QUESTION.PIN(questionId)
            );


            if(response.data && response.data.question){
                toast.success("Question Pinned Successfully")
                fetchSessionDetailsById();
            }
        }catch(error){
            console.error("Error",error);
            toast.error("Failed to update pin status.");
        }
    };

    //Add more question to a session
    const uploadMoreQuestions = async () => {
        
        try{
            setISUpdateLoader(true);
            //Call AI API to generate questions
            const aiResponse = await axiosInstance.post(
                API_PATHS.AI.GENERATE_QUESTIONS,
                {
                    role: sessionData?.role,
                    experience: sessionData?.experience,
                    topicsToFocus: sessionData?.topicToFocus ,
                    numberOfQuestion :10
                }
            );

            //Should be array like [{question,answer}, ...]
            const generatedQuestion = aiResponse.data;

            const response = await axiosInstance.post(
                API_PATHS.QUESTION.ADD_TO_SESSION,
                {
                    sessionId:sessionId,
                    questions: generatedQuestion,
                }
            );

            if(response.data){
                toast.success("Added More Q&A!!");
                fetchSessionDetailsById()
            }
        }catch(error){
            if(error.response && error.response.data.message){
                setErrorMsg(error.response.data.message);
            }else{
                setErrorMsg("Something went wrong. Please try again.")
            }
        }finally{
            setISUpdateLoader(false);
        }
    };

    useEffect(() => {
        if(sessionId){
            fetchSessionDetailsById();
        }

        return () => {};
    }, [sessionId]);

    return(
        <DashboardLayout>
            <RoleInfoHeader
            role={sessionData?.role || ""}
            topicToFocus={sessionData?.topicsToFocus || ""}
            experience={sessionData?.experience || "-"}
            questions={sessionData?.questions?.length || "- "}
            description={sessionData?.description || ""}
            lastUpdated={
                sessionData?.updatedAt
                ? moment(sessionData.updatedAt).format("do MMM YYYY, h:mm a")
                : ""
            }
            />

            <div className='container mx-auto pt-4 pb-4 px-4 md:px-0'>
                <h2 className='text-lg font-semibold color-black'>Interview Q & A</h2>
                <div className='grid grid-cols-12 gap-4 mt-5 mb-10'>
                    <div 
                    className={`col-span-12 ${openLearnMoreDrawer ? "md:col-span-7" : "md:col-span-8"}`}>
                        <AnimatePresence>
                            {sessionData?.questions?.length > 0 ? (
                            sessionData?.questions?.map((data,index) =>{
                                return (
                                    <motion.div
                                    key={data._id || index}
                                    initial={{opacity:0 ,y:-20}}
                                    animate={{opacity:1,y:0}}
                                    exit={{opacity:0,scale:0.95}}
                                    transition={{
                                        duration:0.4,
                                        type:"spring",
                                        stiffness:100,
                                        delay:index*0.1,
                                        damping:15,
                                    }}
                                    layout //This is the key prop that animates position changes
                                    layoutId={`question-${data._id || index}`} // Helps framer track specific items
                                    >
                                        <>
                                        <QuestionCard
                                          question={data?.question}
                                          answer={data?.answer}
                                          onLearnMore={() => generateConceptExplanation(data.question)}
                                          isPinned ={data?.isPinned}
                                          onTogglePin = {() => toogleQuestionPinStatus(data._id)}
                                          />

                                        {!isLoading &&
                                            sessionData?.questions?.length === index+1 &&(
                                                <div className='flex item-center justify-center mt-5'>
                                                    <button
                                                    className="flex item-center gap-3 text-sm text-white font-medium bg-black px-5 py-2 mr-2 rounded text-nowrap cursor-pointer"
                                                    disabled={isLoading || isUpdateLoader}
                                                    onClick={uploadMoreQuestions}
                                                    >
                                                        {isUpdateLoader ? (
                                                            <SpinnerLoader/>
                                                        ):(
                                                            <LuListCollapse className='text-lg'/>
                                                        )}
                                                         Load More
                                                    </button>
                                                </div>
                                            )
                                        }
                                        </>
                                    </motion.div>
                                );
                            })):(
                                !isLoading && !sessionData && !errorMsg ? (
                                    <SkeletonLoader count={3} /> // Show skeleton while initial data is loading
                                ) : (
                                    <p className="text-center text-gray-500">No questions found for this session.</p>
                                )
                            )}
                        </AnimatePresence>

                    </div>
                </div>

                <div>
                    <Drawer 
                    isOpen={openLearnMoreDrawer}
                    onClose={() => setOpenLearnMoreDrawer(false)}
                    title={!isLoading && explanation?.title}
                    >
                        {errorMsg &&(
                            <p className='flex gap-2 text-sm text-amber-600 font-medium'>
                                <LuCircleAlert className='mt-1'/>{errorMsg}
                            </p>
                        )}
                        {isLoading && <SkeletonLoader />}
                        {!isLoading && explanation && (
                            <AIResponsePreview content={explanation?.explanation}/>
                        )}
                    </Drawer>
                </div>

            </div>
        </DashboardLayout>
    )
}

export default InterviewPrep;